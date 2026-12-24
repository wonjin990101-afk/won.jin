/* =====================================================================
   Kiyo 3D — v27 generation-specific GEN builders
   Every Kiyo generation gets its own GEN (RF generator bay) exterior and
   interior. Kiyo E keeps the v26 wheeled 3-step cart built inline in cb.js.

     simple    2300 Kiyo (2004–06)  : smooth single-deck white box RF cart on
               4 casters, front centre U handle + vent slots,
               single AE Apex 1513 (LVBP) + simple wiring
     sidepods  Versys Kiyo45 (2006–07): twin vertical AC / power boxes left &
               right, small low wheeled RF cart between them (front perf grille)
               with Apex 1513 + side AC / power module details
     sloped    Kiyo C / CX (2008~)  : trapezoid sloped-front white caster cart
               (next to EMO) + separate thin vertical control rack XPV559
               (vertical perf panel, LED column); Apex 1513 / early Paramount
     integrated Kiyo F / FX (2014~) : large white perforated integrated lower
               chassis / docking base 853-038269-624 on casters — dense perf
               vent fields, round cable cutout, left service window; inside
               Paramount 3013 / Apex 1513 + integrated Cathode / Bias Match
     dualrack  Kiyo G · GX (2018~) : floor-hugging full-width dark metallic
               rack chassis; front 3 round cooling fans (blades + guard);
               top/side CB11~CB15 L-shaped interlock breaker panel; dual
               rack-mount Bias Gen 1 / Bias Gen 2 (Paramount 3013 style)

   Local frame matches cb.js: floor y=0, +Z = maintenance face (front), +X right.
   ===================================================================== */
(function (global) {
  'use strict';
  const K = global.KiyoKit, M = K.M;

  function ensureMats() {
    if (!M.hvBody) M.hvBody = new THREE.MeshStandardMaterial({ color: 0x24272b, roughness: 0.62, metalness: 0.28, envMapIntensity: 0.65 });
    if (!M.charcoalLv) M.charcoalLv = new THREE.MeshStandardMaterial({ color: 0x33373c, roughness: 0.52, metalness: 0.38, envMapIntensity: 0.75 });
    if (!M.panelSilver) M.panelSilver = new THREE.MeshStandardMaterial({ color: 0xb7bcc0, roughness: 0.5, metalness: 0.45, envMapIntensity: 0.9 });
    if (!M.urethane) M.urethane = new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.88, metalness: 0.05, envMapIntensity: 0.35 });
    if (!M.darkMetal) M.darkMetal = new THREE.MeshStandardMaterial({ color: 0x3a4046, roughness: 0.42, metalness: 0.78, envMapIntensity: 0.95 });
    if (!M.cableBlack) M.cableBlack = new THREE.MeshStandardMaterial({ color: 0x060709, roughness: 1.0, metalness: 0.0, envMapIntensity: 0.22 });
    /* v36 PBR contrast : dark anodised aluminium / brushed silver / bright steel / coloured hoses / LCD glass */
    if (!M.anodChar) M.anodChar = new THREE.MeshStandardMaterial({ color: 0x2d3136, roughness: 0.40, metalness: 0.74, roughnessMap: K.tex('brushed'), envMapIntensity: 0.95 });
    if (!M.anodBlack) M.anodBlack = new THREE.MeshStandardMaterial({ color: 0x141619, roughness: 0.50, metalness: 0.55, envMapIntensity: 0.70 });
    if (!M.brushedSilver) M.brushedSilver = new THREE.MeshStandardMaterial({ color: 0xbabfc4, roughness: 0.34, metalness: 0.80, roughnessMap: K.tex('brushed'), envMapIntensity: 1.15 });
    if (!M.steelBrite) M.steelBrite = new THREE.MeshStandardMaterial({ color: 0xc9ced3, roughness: 0.26, metalness: 0.94, roughnessMap: K.tex('brushed'), envMapIntensity: 1.25 });
    if (!M.hoseBlue || !M.hoseBlue._v36) { M.hoseBlue = new THREE.MeshStandardMaterial({ color: 0x1f63b0, roughness: 0.48, metalness: 0.06, envMapIntensity: 0.75 }); M.hoseBlue._v36 = true; }
    if (!M.hoseRed || !M.hoseRed._v36) { M.hoseRed = new THREE.MeshStandardMaterial({ color: 0xba2f22, roughness: 0.48, metalness: 0.06, envMapIntensity: 0.75 }); M.hoseRed._v36 = true; }
    if (!M.fanBlade) M.fanBlade = new THREE.MeshStandardMaterial({ color: 0x0b0d0f, roughness: 0.72, metalness: 0.12, envMapIntensity: 0.18 });
    if (!M.lcdGlass) M.lcdGlass = new THREE.MeshStandardMaterial({ color: 0x0c1a16, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.26, envMapIntensity: 1.5 });
    if (!M.anodNoise) M.anodNoise = K.tex('brushed');
    if (!M.harnessGrey) M.harnessGrey = new THREE.MeshStandardMaterial({ color: 0x33383d, roughness: 0.78, metalness: 0.08, bumpMap: K.tex('paintNoise'), bumpScale: 0.002, envMapIntensity: 0.5 });
  }

  /* =========================================================
     local geometry helpers (same conventions as cb.js)
     ========================================================= */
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
  function plateYZ(parent, pts, depth, mat, x, opts) {
    opts = opts || {};
    const geo = K.plate(K.shapeFromPts(pts), depth, { b: opts.b != null ? opts.b : 0.005, seg: 2 });
    const m = new THREE.Mesh(geo, mat);
    m.rotation.y = -Math.PI / 2;
    m.position.set(x, 0, 0);
    m.castShadow = true; m.receiveShadow = false;
    if (opts.part) m.userData.part = opts.part;
    parent.add(m);
    return m;
  }
  function ringsAt(parent, pts, R, r, mat, us, opts) {
    opts = opts || {};
    const curve = new THREE.CatmullRomCurve3(pts.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
    const axis = new THREE.Vector3(0, 0, 1);
    us.forEach(function (u) {
      const p = curve.getPointAt(u), t = curve.getTangentAt(u);
      const m = new THREE.Mesh(new THREE.TorusGeometry(R, r, 8, opts.seg || 20), mat);
      m.position.copy(p);
      m.quaternion.setFromUnitVectors(axis, t);
      m.castShadow = false;
      if (opts.part) m.userData.part = opts.part;
      parent.add(m);
    });
  }
  function seamZ(parent, w, h, x, y, z, part) {
    return K.b(parent, w, h, 0.0022, M.seam, x, y, z, { cast: false, part: part });
  }

  /* =========================================================
     v36 helpers — precision hex bolt + washer, perforated band,
     perforated white band, honeycomb vent cut-out, slim wire fan guard,
     recessed LCD + keys, 3D connectors (D-sub, coax, N-type, water),
     LED lenses, ground stud, slim side bracket, heavy-duty caster.
     ========================================================= */
  function hexMats() {
    if (!M.hexStainless) M.hexStainless = new THREE.MeshStandardMaterial({ color: 0xbcb9b1, roughness: 0.28, metalness: 0.84, envMapIntensity: 1.25 });
    if (!M.washerSteel) M.washerSteel = new THREE.MeshStandardMaterial({ color: 0x8e8d88, roughness: 0.36, metalness: 0.82, envMapIntensity: 1.15 });
    if (!M.rivetSteel) M.rivetSteel = new THREE.MeshStandardMaterial({ color: 0x9aa1a8, roughness: 0.34, metalness: 0.85, envMapIntensity: 1.1 });
  }
  /* v36 : M4/M5-scale slim hex bolt + thin washer (about half the old bulk) */
  function hexBolt(parent, x, y, z, r, axis, part, mat) {
    hexMats();
    r = r || 0.0032;
    const ax = axis || 'z';
    const dir = ax.charAt(0) === '-' ? -1 : 1;
    const a = ax.charAt(0) === '-' ? ax.slice(1) : ax;
    const rw = r * 1.30, ww = 0.0011, hw = r * 0.50;
    const o1 = dir * ww * 0.5, o2 = dir * (ww + hw * 0.42);
    const wm = mat || M.hexStainless;
    if (a === 'x') {
      K.cyl(parent, rw, rw, ww, M.washerSteel, x + o1, y, z, { rz: Math.PI / 2, seg: 10, part: part, cast: false });
      K.bolt(parent, x + o2, y, z, r, { axis: 'x', part: part, mat: wm });
    } else if (a === 'y') {
      K.cyl(parent, rw, rw, ww, M.washerSteel, x, y + o1, z, { seg: 10, part: part, cast: false });
      K.bolt(parent, x, y + o2, z, r, { axis: 'y', part: part, mat: wm });
    } else {
      K.cyl(parent, rw, rw, ww, M.washerSteel, x, y, z + o1, { rx: Math.PI / 2, seg: 10, part: part, cast: false });
      K.bolt(parent, x, y, z + o2, r, { axis: 'z', part: part, mat: wm });
    }
  }
  /* tiny flush panel rivet / screw head (r ~2.2 mm) */
  function rivet(parent, x, y, z, axis, part, r) {
    hexMats();
    r = r || 0.0018;
    const ax = axis || 'z';
    if (ax === 'x') K.cyl(parent, r, r, 0.0012, M.rivetSteel, x + 0.0004, y, z, { rz: Math.PI / 2, seg: 8, part: part, cast: false });
    else if (ax === '-x') K.cyl(parent, r, r, 0.0012, M.rivetSteel, x - 0.0004, y, z, { rz: Math.PI / 2, seg: 8, part: part, cast: false });
    else if (ax === 'y') K.cyl(parent, r, r, 0.0012, M.rivetSteel, x, y + 0.0004, z, { seg: 8, part: part, cast: false });
    else if (ax === '-z') K.cyl(parent, r, r, 0.0012, M.rivetSteel, x, y, z - 0.0004, { rx: Math.PI / 2, seg: 8, part: part, cast: false });
    else K.cyl(parent, r, r, 0.0012, M.rivetSteel, x, y, z + 0.0004, { rx: Math.PI / 2, seg: 8, part: part, cast: false });
  }

  /* honeycomb wire-mesh material (transparent line overlay) */
  function honeyMat(rx, ry) {
    const key = 'honey|' + rx + '|' + ry;
    if (!M._honeyM) M._honeyM = {};
    if (!M._honeyM[key]) {
      M._honeyM[key] = new THREE.MeshStandardMaterial({
        map: K.texRep('genHoneycombA', rx, ry), transparent: true, roughness: 0.5, metalness: 0.5,
        envMapIntensity: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
      });
    }
    return M._honeyM[key];
  }
  function honeycombPlane(parent, cx, cy, z, w, h, part, ry) {
    const rx = Math.max(1, +(w / 0.115).toFixed(2)), ryy = Math.max(1, +(h / 0.115).toFixed(2));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), honeyMat(rx, ryy));
    m.position.set(cx, cy, z); m.castShadow = false; m.userData.part = part;
    if (ry) m.rotation.y = ry;
    parent.add(m);
    return m;
  }

  /* recessed rounded cut-out with dark well + fan silhouette + honeycomb mesh
     (fake recess for flat panels; Kiyo E front uses a true extruded cut-out) */
  function ventCutout(parent, cx, cy, z, w, h, opts) {
    opts = opts || {};
    const part = opts.part || 'genCover';
    const r = opts.r != null ? opts.r : Math.min(w, h) * 0.14;
    const frameMat = opts.frameMat || null;
    // dark cavity
    K.pbox(parent, w, h, 0.004, M.deep, cx, cy, z - 0.0005, { r: r, b: 0.0015, part: part, cast: false, seg: 2 });
    // fan silhouette inside (behind the mesh)
    if (opts.fan !== false) {
      const R = Math.min(w, h) * 0.40;
      K.cyl(parent, R, R, 0.0012, M.fanBlade, cx, cy, z + 0.0010, { rx: Math.PI / 2, seg: opts.lod ? 10 : 20, part: part, cast: false });
      if (!opts.lod) {
        for (let i = 0; i < 5; i++) {
          const g = new THREE.BoxGeometry(R * 1.52, R * 0.30, 0.0012); g.translate(R * 0.48, 0, 0); g.rotateX(0.5);
          const bl = new THREE.Mesh(g, M.fanBlade); bl.position.set(cx, cy, z + 0.0019); bl.rotation.z = i * Math.PI * 2 / 5 + (opts.fanPhase || 0); bl.castShadow = false; bl.userData.part = part; parent.add(bl);
        }
        K.cyl(parent, R * 0.24, R * 0.24, 0.0020, M.fanBlade, cx, cy, z + 0.0027, { rx: Math.PI / 2, seg: 14, part: part, cast: false });
        K.torus(parent, R * 0.94, 0.0022, M.fanBlade, cx, cy, z + 0.0018, { seg: 24, tub: 5, part: part, cast: false });
      }
    }
    honeycombPlane(parent, cx, cy, z + 0.0032, w - 0.004, h - 0.004, part);
    if (frameMat) {
      const fw = opts.fw != null ? opts.fw : 0.007, fd = opts.fd != null ? opts.fd : 0.008;
      const zf = z + fd / 2 + 0.0004;
      K.pbox(parent, w + fw * 2, fw, fd, frameMat, cx, cy + h / 2 + fw / 2, zf, { r: 0.0025, b: 0.0012, part: part });
      K.pbox(parent, w + fw * 2, fw, fd, frameMat, cx, cy - h / 2 - fw / 2, zf, { r: 0.0025, b: 0.0012, part: part });
      K.pbox(parent, fw, h, fd, frameMat, cx - w / 2 - fw / 2, cy, zf, { r: 0.0025, b: 0.0012, part: part });
      K.pbox(parent, fw, h, fd, frameMat, cx + w / 2 + fw / 2, cy, zf, { r: 0.0025, b: 0.0012, part: part });
    }
    if (opts.bolts && !opts.lod) {
      hexBolt(parent, cx - w / 2 - 0.014, cy + h / 2 + 0.014, z + 0.001, 0.0022, 'z', part);
      hexBolt(parent, cx + w / 2 + 0.014, cy + h / 2 + 0.014, z + 0.001, 0.0022, 'z', part);
      hexBolt(parent, cx - w / 2 - 0.014, cy - h / 2 - 0.014, z + 0.001, 0.0022, 'z', part);
      hexBolt(parent, cx + w / 2 + 0.014, cy - h / 2 - 0.014, z + 0.001, 0.0022, 'z', part);
    }
  }
  /* legacy name kept for callers : slim-framed theme-colored perf band */
  function intakeGrille(parent, cx, cy, z, w, h, opts) {
    opts = opts || {};
    const part = opts.part || 'genCover';
    const fm = opts.frameMat || null;
    ventCutout(parent, cx, cy, z, w, h, { part: part, frameMat: fm, fw: opts.fw || 0.007, fd: 0.009, lod: !opts.slats, bolts: !!opts.bolts, fan: opts.fan !== false, r: Math.min(w, h) * 0.16 });
  }

  /* white perforated ventilation band (dark backing + perforated sheet + slim frame) */
  function perfBand(parent, cx, cy, z, w, h, part, opts) {
    opts = opts || {};
    K.b(parent, w, h, 0.003, M.innerDark, cx, cy, z - 0.0015, { cast: false, part: part });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), K.perfMat('genPerfHoles', opts.rx != null ? opts.rx : +(w / 0.22).toFixed(2), opts.ry != null ? opts.ry : +(h / 0.22).toFixed(2)));
    m.position.set(cx, cy, z + 0.0018); m.userData.part = part; m.castShadow = false; parent.add(m);
    if (opts.frame) {
      const fm = opts.frameMat || M.greyPanel, fw = opts.fw || 0.006;
      K.pbox(parent, w + fw * 2, fw, 0.006, fm, cx, cy + h / 2 + fw / 2, z + 0.002, { r: 0.002, b: 0.001, part: part, cast: false });
      K.pbox(parent, w + fw * 2, fw, 0.006, fm, cx, cy - h / 2 - fw / 2, z + 0.002, { r: 0.002, b: 0.001, part: part, cast: false });
      K.pbox(parent, fw, h, 0.006, fm, cx - w / 2 - fw / 2, cy, z + 0.002, { r: 0.002, b: 0.001, part: part, cast: false });
      K.pbox(parent, fw, h, 0.006, fm, cx + w / 2 + fw / 2, cy, z + 0.002, { r: 0.002, b: 0.001, part: part, cast: false });
    }
    return m;
  }

  /* slim round wire fan guard (dark well + blades + thin concentric rings) */
  function fanGuard(parent, x, y, z, R, lod, part, opts) {
    opts = opts || {};
    const matRing = opts.mat || M.steel;
    const matDark = opts.matDark || M.steelDark;
    const fg = new THREE.Group(); fg.position.set(x, y, z); if (opts.ry) fg.rotation.y = opts.ry; parent.add(fg);
    K.cyl(fg, R * 0.98, R * 0.98, 0.008, M.deep, 0, 0, -0.005, { rx: Math.PI / 2, seg: lod ? 14 : 26, part: part, cast: false });
    const fb = lod ? 4 : 7;
    for (let i = 0; i < fb; i++) {
      const a = (i / fb) * Math.PI * 2;
      const geo = new THREE.BoxGeometry(R * 0.70, R * 0.24, 0.0022);
      geo.translate(R * 0.48, 0, 0); geo.rotateX(0.55);
      const bl = K.mesh(geo, M.fanBlade, 0, 0, -0.002, { parent: fg, part: part, cast: false });
      bl.rotation.z = a;
    }
    K.cyl(fg, R * 0.24, R * 0.24, 0.020, M.dark, 0, 0, 0.002, { rx: Math.PI / 2, seg: 14, part: part });
    K.torus(fg, R, 0.0048, matDark, 0, 0, 0.010, { seg: lod ? 16 : 30, tub: 6, part: part, cast: false });
    (lod ? [0.55] : [0.72, 0.47, 0.22]).forEach(function (k) {
      K.torus(fg, R * k, 0.0015, matRing, 0, 0, 0.012, { seg: lod ? 14 : 28, tub: 4, part: part, cast: false });
    });
    K.b(fg, R * 2, 0.0020, 0.0014, matRing, 0, 0, 0.0125, { part: part, cast: false });
    K.b(fg, 0.0020, R * 2, 0.0014, matRing, 0, 0, 0.0125, { part: part, cast: false });
    return fg;
  }

  function lcdScreenMat(name) {
    if (!M._lcdMats) M._lcdMats = {};
    if (!M._lcdMats[name]) M._lcdMats[name] = new THREE.MeshBasicMaterial({ map: K.tex(name), toneMapped: false });
    return M._lcdMats[name];
  }
  /* recessed LCD display : black bezel, glowing screen, slim bezel lips, glass pane */
  function lcdBox(parent, cx, cy, z, w, h, part, texName, opts) {
    opts = opts || {};
    K.pbox(parent, w + 0.010, h + 0.010, 0.0035, M.anodBlack, cx, cy, z + 0.0018, { r: 0.002, b: 0.001, part: part, cast: false });
    K.pbox(parent, w, h, 0.0020, M.deep, cx, cy, z + 0.0032, { r: 0.001, b: 0.0006, part: part, cast: false });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lcdScreenMat(texName));
    scr.position.set(cx, cy, z + 0.0043); scr.userData.part = part; parent.add(scr);
    const bz = z + 0.0055, bt = 0.0016;
    K.b(parent, w + 0.004, bt, 0.0022, M.anodBlack, cx, cy + h / 2 + bt / 2, bz, { cast: false, part: part });
    K.b(parent, w + 0.004, bt, 0.0022, M.anodBlack, cx, cy - h / 2 - bt / 2, bz, { cast: false, part: part });
    K.b(parent, bt, h, 0.0022, M.anodBlack, cx - w / 2 - bt / 2, cy, bz, { cast: false, part: part });
    K.b(parent, bt, h, 0.0022, M.anodBlack, cx + w / 2 + bt / 2, cy, bz, { cast: false, part: part });
    if (!opts.lod) {
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M.lcdGlass);
      gl.position.set(cx, cy, z + 0.0050); gl.castShadow = false; gl.userData.part = part; parent.add(gl);
    }
  }
  /* slim membrane keys in a dark keypad strip */
  function keypad(parent, cx, cy, z, w, part, n, lod) {
    const h = 0.0060;
    K.pbox(parent, w + 0.008, h + 0.004, 0.0020, M.anodBlack, cx, cy, z + 0.0010, { r: 0.001, b: 0.0005, part: part, cast: false });
    for (let i = 0; i < n; i++) {
      const bx = cx - w / 2 + 0.005 + i * ((w - 0.010) / Math.max(1, n - 1));
      K.pbox(parent, w * 0.115, h * 0.82, 0.0022, M.darkMetal, bx, cy, z + 0.0026, { r: 0.001, b: 0.0005, part: part, cast: false });
      if (!lod) K.cyl(parent, 0.0009, 0.0009, 0.0012, i === 0 ? M.ledGreen : M.ledOff, bx, cy + 0.0018, z + 0.0038, { rx: Math.PI / 2, seg: 6, part: part, cast: false });
    }
  }
  /* legacy operator strip : recessed LCD + keypad row underneath */
  function operatorStrip(parent, cx, cy, z, w, part, lcdTex, opts) {
    opts = opts || {};
    const h = opts.h || w * 0.30;
    lcdBox(parent, cx, cy, z, w, h, part, lcdTex, { lod: opts.lod });
    keypad(parent, cx, cy - h / 2 - 0.010, z, w, part, opts.buttons != null ? opts.buttons : 4, opts.lod);
  }

  /* vertical D-sub connector (pins stacked along Y), facing +Z */
  function dsubV(parent, cx, cy, z, w, h, nRows, part, lod) {
    K.pbox(parent, w + 0.014, h + 0.006, 0.0022, M.steelBrite, cx, cy, z + 0.0011, { r: 0.0025, b: 0.001, part: part });
    K.pbox(parent, w, h, 0.0030, M.darkMetal, cx, cy, z + 0.0030, { r: 0.003, b: 0.0015, part: part });
    K.b(parent, w * 0.70, h * 0.90, 0.0022, M.deep, cx, cy, z + 0.0046, { cast: false, part: part });
    [cy - h / 2 - 0.006, cy + h / 2 + 0.006].forEach(function (yy) {
      K.cyl(parent, 0.0026, 0.0026, 0.006, M.steelBrite, cx, yy, z + 0.003, { rx: Math.PI / 2, seg: 8, part: part });
      if (!lod) K.cyl(parent, 0.0018, 0.0018, 0.0018, M.steelBrite, cx, yy, z + 0.0062, { rx: Math.PI / 2, seg: 6, part: part, cast: false });
    });
    if (!lod) for (let i = 0; i < nRows; i++) for (let j = 0; j < 2; j++) {
      K.b(parent, 0.0016, 0.0016, 0.0006, M.brass, cx - 0.0045 + j * 0.009, cy - h * 0.38 + i * (h * 0.76 / Math.max(1, nRows - 1)), z + 0.0058, { cast: false, part: part });
    }
  }
  /* horizontal D-sub connector (pins stacked along X), facing +Z */
  function dsubH(parent, cx, cy, z, w, h, nCols, part, lod) {
    K.pbox(parent, w + 0.010, h + 0.006, 0.0022, M.steelBrite, cx, cy, z + 0.0011, { r: 0.0025, b: 0.001, part: part });
    K.pbox(parent, w, h, 0.0030, M.darkMetal, cx, cy, z + 0.0030, { r: 0.0025, b: 0.0012, part: part });
    K.b(parent, w * 0.88, h * 0.64, 0.0022, M.deep, cx, cy, z + 0.0046, { cast: false, part: part });
    [cx - w / 2 - 0.005, cx + w / 2 + 0.005].forEach(function (xx) {
      K.cyl(parent, 0.0024, 0.0024, 0.006, M.steelBrite, xx, cy, z + 0.003, { rx: Math.PI / 2, seg: 8, part: part });
    });
    if (!lod) for (let i = 0; i < nCols; i++) for (let j = 0; j < 2; j++) {
      K.b(parent, 0.0016, 0.0016, 0.0006, M.brass, cx - w * 0.34 + i * (w * 0.68 / Math.max(1, nCols - 1)), cy - 0.0028 + j * 0.0056, z + 0.0058, { cast: false, part: part });
    }
  }
  /* small round coax jack : hex nut + brass barrel + bore */
  function coaxJack(parent, cx, cy, z, r, part, lod) {
    r = r || 0.0048;
    K.cyl(parent, r * 1.5, r * 1.5, 0.0026, M.brass, cx, cy, z + 0.0013, { rx: Math.PI / 2, seg: 6, part: part, cast: false });
    K.cyl(parent, r, r, 0.010, M.brass, cx, cy, z + 0.0070, { rx: Math.PI / 2, seg: lod ? 10 : 16, part: part });
    K.torus(parent, r * 0.96, 0.0009, M.brass, cx, cy, z + 0.0122, { seg: 14, tub: 5, part: part, cast: false });
    K.cyl(parent, r * 0.50, r * 0.50, 0.002, M.deep, cx, cy, z + 0.0120, { rx: Math.PI / 2, seg: 10, part: part, cast: false });
  }
  /* N-type / 7-16 DIN RF output : 4-bolt flange + barrel + hex lock nut + ceramic + pin */
  function nTypeFront(parent, cx, cy, z, part, lod, scale) {
    const s = scale || 1;
    const fr = 0.021 * s;
    K.pbox(parent, fr * 2, fr * 2, 0.0026, M.steelBrite, cx, cy, z + 0.0013, { r: 0.002, b: 0.001, part: part });
    if (!lod) {
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) {
        K.bolt(parent, cx + q[0] * fr * 0.78, cy + q[1] * fr * 0.78, z + 0.0028, 0.0016, { part: part, mat: M.steelBrite });
      });
    }
    K.cyl(parent, 0.0110 * s, 0.0110 * s, 0.0040 * s, M.steelBrite, cx, cy, z + 0.0046 * s, { rx: Math.PI / 2, seg: 6, part: part });     // lock nut (hex)
    K.cyl(parent, 0.0090 * s, 0.0090 * s, 0.024 * s, M.nickel, cx, cy, z + 0.016 * s, { rx: Math.PI / 2, seg: lod ? 12 : 20, part: part });        // barrel
    K.torus(parent, 0.0092 * s, 0.0016 * s, M.steelBrite, cx, cy, z + 0.028 * s, { seg: lod ? 12 : 20, tub: 5, part: part, cast: false });         // knurl ring
    if (!lod) {
      K.cyl(parent, 0.0056 * s, 0.0056 * s, 0.0026 * s, M.ceramic, cx, cy, z + 0.029 * s, { rx: Math.PI / 2, seg: 16, part: part, cast: false });
      K.cyl(parent, 0.0017 * s, 0.0017 * s, 0.009 * s, M.brass, cx, cy, z + 0.032 * s, { rx: Math.PI / 2, seg: 10, part: part, cast: false });
    }
  }
  /* quick-disconnect water fitting : dark block + bright collar + coloured ring + bore */
  function waterFitting(parent, cx, cy, z, part, colorMat, lod) {
    K.pbox(parent, 0.042, 0.032, 0.010, M.darkMetal, cx, cy, z + 0.005, { r: 0.003, b: 0.0015, part: part });
    K.cyl(parent, 0.0110, 0.0110, 0.016, M.steelBrite, cx, cy, z + 0.018, { rx: Math.PI / 2, seg: lod ? 12 : 20, part: part });
    K.torus(parent, 0.0110, 0.0020, colorMat || M.hoseBlue, cx, cy, z + 0.0255, { seg: lod ? 12 : 20, tub: 6, part: part, cast: false });
    K.cyl(parent, 0.0074, 0.0074, 0.002, M.deep, cx, cy, z + 0.027, { rx: Math.PI / 2, seg: 14, part: part, cast: false });
  }
  /* LED lens : thin chrome bezel + coloured domed lens */
  function ledLens(parent, cx, cy, z, matName, r, part, lod) {
    r = r || 0.0040;
    K.torus(parent, r * 1.18, 0.0009, M.steelBrite, cx, cy, z + 0.0012, { seg: lod ? 10 : 18, tub: 5, part: part, cast: false });
    K.cyl(parent, r, r, 0.0022, M[matName], cx, cy, z + 0.0014, { rx: Math.PI / 2, seg: lod ? 10 : 16, part: part, cast: false });
    if (!lod) {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), M[matName]);
      dome.scale.z = 0.55; dome.position.set(cx, cy, z + 0.0024); dome.castShadow = false; dome.userData.part = part; parent.add(dome);
    }
  }
  /* grounding stud : star washer + brass stud + hex nut */
  function groundStud(parent, cx, cy, z, part, lod) {
    K.cyl(parent, 0.0052, 0.0052, 0.0012, M.steelBrite, cx, cy, z + 0.0006, { rx: Math.PI / 2, seg: 12, part: part, cast: false });
    K.cyl(parent, 0.0028, 0.0028, 0.012, M.brass, cx, cy, z + 0.0062, { rx: Math.PI / 2, seg: 12, part: part });
    K.cyl(parent, 0.0046, 0.0046, 0.0030, M.brass, cx, cy, z + 0.0040, { rx: Math.PI / 2, seg: 6, part: part, cast: false });
    if (!lod) K.cyl(parent, 0.0018, 0.0018, 0.002, M.deep, cx, cy, z + 0.0124, { rx: Math.PI / 2, seg: 8, part: part, cast: false });
  }
  /* slim angle side mounting bracket */
  function sideBracket(parent, x, y, z, sign, part, opts) {
    opts = opts || {};
    const len = opts.len || 0.34;
    K.pbox(parent, 0.010, 0.016, len, M.steelDark, x + sign * 0.006, y, z, { r: 0.002, b: 0.001, part: part });
    K.pbox(parent, 0.018, 0.0030, len, M.steel, x + sign * 0.014, y + 0.0065, z, { r: 0.0015, b: 0.0008, part: part, cast: false });
    if (!opts.lod) {
      [-len * 0.36, len * 0.36].forEach(function (dz) {
        hexBolt(parent, x + sign * 0.010, y, z + dz, 0.0024, sign > 0 ? 'x' : '-x', part);
      });
    }
  }

  /* heavy-duty industrial swivel caster (Ø 84 mm urethane wheel, steel fork, brake pedal) */
  function addCaster(parent, cx, topY, cz, yaw, opts) {
    opts = opts || {};
    const part = opts.part || 'genCover';
    const simple = !!opts.simple;
    const cg = new THREE.Group(); cg.name = 'Caster'; cg.position.set(cx, 0, cz); cg.rotation.y = yaw || 0; parent.add(cg);
    const R = 0.042, W = 0.030, tr = 0.026;
    // top mounting plate + 4 small bolt heads
    K.pbox(cg, 0.080, 0.005, 0.080, M.steelDark, 0, topY - 0.0025, 0, { r: 0.005, b: 0.0015, part: part });
    if (!simple) {
      [[-0.026, -0.026], [0.026, -0.026], [-0.026, 0.026], [0.026, 0.026]].forEach(function (b) {
        K.bolt(cg, b[0], topY - 0.0055, b[1], 0.0032, { axis: 'y', part: part });
      });
    }
    // swivel race
    K.cyl(cg, 0.028, 0.031, 0.014, M.steel, 0, topY - 0.012, 0, { seg: simple ? 12 : 18, part: part });
    if (!simple) K.torus(cg, 0.030, 0.0024, M.steelDark, 0, topY - 0.019, 0, { rx: Math.PI / 2, seg: 18, tub: 5, part: part, cast: false });
    // fork bridge + cheeks
    K.pbox(cg, 0.062, 0.007, 0.052, M.steel, 0, topY - 0.024, tr * 0.45, { r: 0.003, b: 0.0015, part: part });
    [-0.0225, 0.0225].forEach(function (dx) {
      K.pbox(cg, 0.0055, R + 0.026, 0.042, M.steelDark, dx, R + 0.010, tr, { r: 0.0045, b: 0.0018, part: part });
      if (!simple) K.bolt(cg, dx + (dx > 0 ? 0.0038 : -0.0038), R, tr, 0.0052, { axis: 'x', part: part, mat: M.steel });
    });
    // axle + treaded urethane wheel + hub
    K.cyl(cg, 0.0055, 0.0055, 0.056, M.steel, 0, R, tr, { rz: Math.PI / 2, seg: 10, part: part });
    K.cyl(cg, R, R, W, M.urethane, 0, R, tr, { rz: Math.PI / 2, seg: simple ? 16 : 24, part: part });
    if (!simple) {
      [-W / 2 + 0.003, W / 2 - 0.003].forEach(function (dx) {
        K.torus(cg, R - 0.003, 0.0028, M.urethane, dx, R, tr, { ry: Math.PI / 2, seg: 24, tub: 6, part: part, cast: false });
      });
      K.cyl(cg, 0.019, 0.019, W + 0.004, M.steelDark, 0, R, tr, { rz: Math.PI / 2, seg: 18, part: part });
      K.cyl(cg, 0.008, 0.008, W + 0.014, M.steel, 0, R, tr, { rz: Math.PI / 2, seg: 12, part: part });
    }
    if (opts.brake && !simple) {
      // stamped steel brake pedal behind the wheel
      K.pbox(cg, 0.022, 0.0045, 0.046, M.steelDark, 0.018, topY - 0.044, tr + 0.038, { r: 0.002, b: 0.001, rz: 0.34, part: part });
      K.pbox(cg, 0.018, 0.0035, 0.016, M.steel, 0.018, topY - 0.052, tr + 0.060, { r: 0.0015, b: 0.001, rz: 0.34, part: part });
    }
    return cg;
  }
  /* threaded levelling foot (hex nut + stem + round pad) under a cart deck */
  function levelFoot(parent, cx, topY, cz, part) {
    K.cyl(parent, 0.0048, 0.0048, topY - 0.012, M.steel, cx, 0.012 + (topY - 0.012) / 2, cz, { seg: 10, part: part, cast: false });
    K.cyl(parent, 0.0090, 0.0090, 0.006, M.steelDark, cx, topY - 0.010, cz, { seg: 6, part: part, cast: false });
    K.cyl(parent, 0.021, 0.023, 0.006, M.urethane, cx, 0.005, cz, { seg: 18, part: part, cast: false });
  }

  /* rolling cart deck (always visible) + swivel casters; returns deck top y */
  function cartBase(genRoot, X0, X1, Z0, Z1, opts) {
    opts = opts || {};
    const lod = !!opts.lod, CW = opts.paint;
    const cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2, W = X1 - X0, D = Z1 - Z0;
    const DY = opts.deckY != null ? opts.deckY : 0.100;
    const DT = opts.deckT != null ? opts.deckT : 0.018;
    K.pbox(genRoot, W - 0.008, DT, D - 0.008, CW, cx, DY, cz, { r: 0.006, b: 0.002, part: 'genCover', name: 'GenCartDeck' });
    K.b(genRoot, W - 0.040, 0.005, D - 0.040, M.seam, cx, DY - DT / 2 - 0.002, cz, { cast: false, part: 'genCover' });
    const topY = DY - DT / 2;
    const ix = opts.inset != null ? opts.inset : 0.068, iz = opts.insetZ != null ? opts.insetZ : 0.080;
    const xs = opts.extraMid ? [X0 + ix, cx, X1 - ix] : [X0 + ix, X1 - ix];
    xs.forEach(function (x, i) {
      addCaster(genRoot, x, topY, Z1 - iz, i % 2 ? -0.42 : 0.14, { brake: true, simple: lod, part: 'genCover' });
      addCaster(genRoot, x, topY, Z0 + iz, i % 2 ? -0.20 : 0.52, { simple: lod, part: 'genCover' });
    });
    if (!lod) {
      if (opts.feet !== false) [[X0 + 0.030, Z0 + 0.030], [X1 - 0.030, Z0 + 0.030], [X0 + 0.030, Z1 - 0.030], [X1 - 0.030, Z1 - 0.030]].forEach(function (p) {
        levelFoot(genRoot, p[0], topY, p[1], 'genCover');
      });
      [[X0 + 0.045, Z0 + 0.045], [X1 - 0.045, Z0 + 0.045], [X0 + 0.045, Z1 - 0.045], [X1 - 0.045, Z1 - 0.045]].forEach(function (p) {
        hexBolt(genRoot, p[0], DY + DT / 2 + 0.0006, p[1], 0.0030, 'y', 'genCover');
      });
    }
    return DY + DT / 2;
  }

  /* =========================================================
     AE Apex 1513 (LVBP) v36 — real 3D front hardware over the
     clean anodised panel (no flat sticker seats):
       hooded 4-pin 208 V inlet + bail, 3-pole breaker with toggle
       levers, water quick-disconnects (blue OUT / red IN), CEX coax
       ×2, User 25-pin & Host 9-pin D-Sub, 6 LED lenses, N-type RF
       output with lock nut, ground stud, recessed LCD + 4 keys
     W 0.520 × H 0.208 × D 0.568  (local origin bottom-centre)
     ========================================================= */
  function apexModule(lod, part) {
    ensureMats();
    const g = new THREE.Group(); g.name = 'Apex1513';
    const W = 0.520, H = 0.208, D = 0.568, FZ = D / 2 + 0.012;
    const DW = W - 0.008, DH = H - 0.008;
    const fx = function (u) { return -DW / 2 + u * DW; };
    const fy = function (t) { return (H + DH) / 2 - t * DH; };
    const z0 = FZ + 0.0008;
    // chassis + top cover plate with rear vent slots
    K.pbox(g, W, H, D, M.hvBody, 0, H / 2, 0, { r: 0.006, b: 0.003, part: part, name: 'ApexBody' });
    K.pbox(g, W - 0.024, 0.0035, D - 0.034, M.anodChar, 0, H + 0.001, -0.006, { r: 0.002, b: 0.0012, part: part });
    if (!lod) {
      for (let i = 0; i < 9; i++) K.b(g, W - 0.130, 0.0020, 0.010, M.deep, 0, H + 0.0030, 0.110 + i * 0.016, { cast: false, part: part });
      [[-0.225, -0.255], [0.225, -0.255], [-0.225, 0.245], [0.225, 0.245]].forEach(function (p) {
        hexBolt(g, p[0], H + 0.0030, p[1], 0.0024, 'y', part);
      });
    }
    // recessed dark front bezel frame + anodised front panel plate
    K.pbox(g, W + 0.004, H + 0.004, 0.008, M.anodBlack, 0, H / 2, D / 2 + 0.004, { r: 0.008, b: 0.002, part: part });
    K.pbox(g, W - 0.006, H - 0.006, 0.010, M.anodChar, 0, H / 2, D / 2 + 0.007, { r: 0.003, b: 0.0015, part: part });
    K.decal(g, K.tex('apexFaceV36'), DW, DH, 0, H / 2, z0, { part: part });

    // hooded 4-pin 208 V AC input
    (function () {
      const cx = fx(0.154), cy = fy(0.440);
      K.pbox(g, 0.082, 0.070, 0.004, M.anodBlack, cx, cy, z0 + 0.0020, { r: 0.003, b: 0.0012, part: part, cast: false });
      K.pbox(g, 0.060, 0.054, 0.014, M.darkMetal, cx, cy, z0 + 0.0090, { r: 0.005, b: 0.0025, part: part });
      K.b(g, 0.046, 0.040, 0.005, M.deep, cx, cy, z0 + 0.0170, { cast: false, part: part });
      [[-0.0115, -0.0105], [0.0115, -0.0105], [-0.0115, 0.0105], [0.0115, 0.0105]].forEach(function (p) {
        K.cyl(g, 0.0034, 0.0034, 0.013, M.brass, cx + p[0], cy + p[1], z0 + 0.020, { rx: Math.PI / 2, seg: 12, part: part });
      });
      if (!lod) {
        [-0.043, 0.043].forEach(function (dx) { K.pbox(g, 0.006, 0.062, 0.009, M.steelBrite, cx + dx, cy, z0 + 0.006, { r: 0.0018, b: 0.0008, part: part }); });
        K.cyl(g, 0.0022, 0.0022, 0.068, M.steelBrite, cx, cy - 0.040, z0 + 0.007, { rz: Math.PI / 2, seg: 10, part: part, cast: false });
      }
    })();
    // 3-pole circuit breaker with protruding toggle levers
    (function () {
      const cx = fx(0.388), cy = fy(0.360);
      K.pbox(g, 0.146, 0.066, 0.014, M.anodBlack, cx, cy, z0 + 0.007, { r: 0.003, b: 0.0015, part: part });
      K.pbox(g, 0.134, 0.052, 0.006, M.charcoalLv, cx, cy, z0 + 0.017, { r: 0.002, b: 0.001, part: part });
      [0.305, 0.388, 0.471].forEach(function (u) {
        const tx = fx(u);
        K.b(g, 0.028, 0.040, 0.005, M.deep, tx, cy, z0 + 0.0205, { cast: false, part: part });
        K.pbox(g, 0.018, 0.028, 0.010, M.darkMetal, tx, cy + 0.005, z0 + 0.029, { r: 0.002, b: 0.0012, part: part, rx: -0.36 });
        K.cyl(g, 0.0038, 0.0038, 0.022, M.black, tx, cy + 0.009, z0 + 0.036, { rz: Math.PI / 2, seg: 12, part: part, cast: false });
      });
    })();
    // water quick-disconnects (blue OUT / red IN)
    waterFitting(g, fx(0.112), fy(0.805), z0, part, M.hoseBlue, lod);
    waterFitting(g, fx(0.868), fy(0.805), z0, part, M.hoseRed, lod);
    // small test jack + User 25-pin D-Sub + CEX coax + Host 9-pin
    K.cyl(g, 0.0032, 0.0032, 0.008, M.brass, fx(0.328), fy(0.655), z0 + 0.004, { rx: Math.PI / 2, seg: 12, part: part });
    dsubV(g, fx(0.636), fy(0.430), z0, 0.022, 0.060, 13, part, lod);
    [0.106, 0.224].forEach(function (t) { coaxJack(g, fx(0.622), fy(t), z0, 0.0046, part, lod); });
    dsubV(g, fx(0.870), fy(0.550), z0, 0.017, 0.042, 5, part, lod);
    // 6 LED lenses
    ['ledGreen', 'ledOff', 'ledAmber', 'ledOff', 'ledOff', 'ledOff'].forEach(function (mn, i) {
      ledLens(g, fx(0.818), fy(0.095 + i * 0.060), z0, mn, 0.0038, part, lod);
    });
    // N-type RF output + ground stud
    nTypeFront(g, fx(0.496), fy(0.850), z0, part, lod, 0.92);
    groundStud(g, fx(0.660), fy(0.790), z0, part, lod);
    // recessed LCD + 4 keys
    lcdBox(g, fx(0.623), fy(0.108), z0, 0.062, 0.022, part, 'genLcdApex', { lod: lod });
    keypad(g, fx(0.623), fy(0.108) - 0.0195, z0, 0.062, part, 4, lod);
    // corner panel screws (small)
    if (!lod) [[0.014, 0.07], [0.986, 0.07], [0.014, 0.93], [0.986, 0.93]].forEach(function (p) {
      rivet(g, fx(p[0]), fy(p[1]), z0, 'z', part, 0.0018);
    });
    // sides : vent slots + fan guard + L bracket
    [-1, 1].forEach(function (sd) {
      const x = sd * (W / 2 + 0.0004);
      if (!lod) for (let i = 0; i < 8; i++) K.b(g, 0.0012, 0.0045, 0.20, M.deep, x + sd * 0.0002, 0.040 + i * 0.014, 0.020, { cast: false, part: part });
      fanGuard(g, sd * (W / 2 + 0.0012), H * 0.52, -0.140, 0.058, lod, part, { ry: sd > 0 ? Math.PI / 2 : -Math.PI / 2 });
      sideBracket(g, sd * W / 2, 0.010, 0, sd, part, { lod: lod, len: 0.38 });
    });
    // top labels + model decal
    K.decal(g, K.tex('warnSmallC'), 0.085, 0.028, fx(0.26), H + 0.0010, -0.210, { rx: -Math.PI / 2, part: part });
    K.decal(g, K.dynText('AE APEX 1513 \u00B7 Lam 660-032596-014', { w: 640, h: 64, bg: '#1a1d20', color: '#e6eaed', size: 34, weight: '700', border: '#7d858c', borderW: 3 }), 0.175, 0.017, 0.010, H + 0.0032, 0.170, { rx: -Math.PI / 2, part: part });
    return g;
  }
  function apexPorts(mx, my, mz) {
    return {
      rf: [mx - 0.002, my + 0.031, mz + 0.356],
      w1: [mx - 0.202, my + 0.041, mz + 0.330],
      w2: [mx + 0.191, my + 0.041, mz + 0.330],
      pw: [mx - 0.180, my + 0.117, mz + 0.330],
      cc: [mx + 0.192, my + 0.094, mz + 0.326]
    };
  }

  /* =========================================================
     AE Paramount 3013 (HVBP) v36 — brushed silver front sheet with
     real 3D angled louver slats, black badge plate, LED lenses,
     D-Sub, recessed LCD, and a fully 3D top connector deck
     (AC inlet + bail, N-type RF, water quick-disconnects blue/red,
     User 25-pin & Host 9-pin D-Sub, CEX coax ×4, DIP switch, PE stud)
     W 0.540 × H 0.240 × D 0.580  (local origin bottom-centre)
     ========================================================= */
  function paramountModule(lod, part) {
    ensureMats();
    const g = new THREE.Group(); g.name = 'Paramount3013';
    const W = 0.540, H = 0.240, D = 0.580, FZ = D / 2 + 0.010;
    const DW = W - 0.008, DH = H - 0.008;
    const fx = function (u) { return -DW / 2 + u * DW; };
    const fy = function (t) { return (H + DH) / 2 - t * DH; };
    const z0 = FZ + 0.0008;
    // chassis + brushed silver front sheet
    K.pbox(g, W, H, D, M.hvBody, 0, H / 2, 0, { r: 0.006, b: 0.003, part: part, name: 'HvbpBody' });
    K.pbox(g, W - 0.006, H - 0.006, 0.010, M.brushedSilver, 0, H / 2, D / 2 + 0.005, { r: 0.003, b: 0.0015, part: part });
    K.decal(g, K.tex('paramountFaceV36'), DW, DH, 0, H / 2, z0, { part: part });
    // real 3D louver bank : 7 angled silver slats inside the dark well + slim frame
    (function () {
      const u0 = 0.235, u1 = 0.800, t0 = 0.090, t1 = 0.970;
      const cx = (fx(u0) + fx(u1)) / 2, cy = (fy(t0) + fy(t1)) / 2;
      const w = fx(u1) - fx(u0), h = fy(t0) - fy(t1);
      // slightly proud dark well lip (frame)
      const fw = 0.006, fd = 0.009;
      K.pbox(g, w + fw * 2, fw, fd, M.brushedSilver, cx, cy + h / 2 + fw / 2, z0 + fd / 2, { r: 0.002, b: 0.001, part: part });
      K.pbox(g, w + fw * 2, fw, fd, M.brushedSilver, cx, cy - h / 2 - fw / 2, z0 + fd / 2, { r: 0.002, b: 0.001, part: part });
      K.pbox(g, fw, h, fd, M.brushedSilver, cx - w / 2 - fw / 2, cy, z0 + fd / 2, { r: 0.002, b: 0.001, part: part });
      K.pbox(g, fw, h, fd, M.brushedSilver, cx + w / 2 + fw / 2, cy, z0 + fd / 2, { r: 0.002, b: 0.001, part: part });
      // 7 slats (each angled 36° ; front lip bright, gaps dark)
      const rows = 7, rh = h / rows, sw = w - 0.014;
      for (let i = 0; i < rows; i++) {
        const sy = cy - h / 2 + (i + 0.50) * rh;
        K.pbox(g, sw, 0.0062, rh * 0.86, M.brushedSilver, cx, sy, z0 + 0.0075, { r: 0.0018, b: 0.001, part: part, rx: 0.58, cast: false });
        K.b(g, sw, 0.0026, 0.0012, M.deep, cx, sy - rh * 0.28, z0 + 0.0040, { cast: false, part: part });
      }
      if (!lod) {
        [[cx - w / 2 - 0.014, cy + h / 2 + 0.014], [cx + w / 2 + 0.014, cy + h / 2 + 0.014], [cx - w / 2 - 0.014, cy - h / 2 - 0.014], [cx + w / 2 + 0.014, cy - h / 2 - 0.014]].forEach(function (p) {
          hexBolt(g, p[0], p[1], z0 + 0.0006, 0.0022, 'z', part);
        });
      }
    })();
    // black badge plate (3D) + Paramount decal
    K.pbox(g, 0.104, 0.026, 0.004, M.anodBlack, fx(0.128), fy(0.565), z0 + 0.002, { r: 0.002, b: 0.001, part: part });
    K.decal(g, K.tex('paramountBadge'), 0.098, 0.020, fx(0.128), fy(0.565), z0 + 0.0044, { part: part });
    // status LEDs + 9-pin D-Sub (right strip)
    ['ledGreen', 'ledOff', 'ledAmber', 'ledOff', 'ledOff', 'ledOff'].forEach(function (mn, i) {
      ledLens(g, fx(0.832), fy(0.200 + i * 0.090), z0, mn, 0.0036, part, lod);
    });
    dsubV(g, fx(0.888), fy(0.860), z0, 0.016, 0.040, 5, part, lod);
    // recessed LCD + 4 keys (left column)
    lcdBox(g, fx(0.115), fy(0.115), z0, 0.074, 0.026, part, 'genLcdParamount', { lod: lod });
    keypad(g, fx(0.115), fy(0.115) - 0.0225, z0, 0.074, part, 4, lod);
    if (!lod) [[0.024, 0.08], [0.986, 0.08], [0.024, 0.94], [0.986, 0.94]].forEach(function (p) {
      rivet(g, fx(p[0]), fy(p[1]), z0, 'z', part, 0.0018);
    });

    // ---- top connector deck : all 3D hardware on a clean anodised deck plate ----
    const DKC = -0.082, DKY = H + 0.006;
    K.pbox(g, W - 0.016, 0.008, 0.404, M.anodChar, 0, H + 0.004, DKC, { r: 0.004, b: 0.002, part: part, name: 'ParamountDeck' });
    const dkw = 0.508, dkd = 0.388;
    const dkdPlane = new THREE.Mesh(new THREE.PlaneGeometry(dkw, dkd), K.labelMat(K.tex('paramountDeckV36'), { opaque: true, roughness: 0.52 }));
    dkdPlane.rotation.x = -Math.PI / 2; dkdPlane.position.set(0, DKY + 0.0008, DKC); dkdPlane.userData.part = part; dkdPlane.castShadow = false; g.add(dkdPlane);
    // slim rim bars around the deck
    [[0, dkd / 2 + 0.004, dkw + 0.012, 0.006], [0, -dkd / 2 - 0.004, dkw + 0.012, 0.006]].forEach(function (b) {
      K.pbox(g, b[2], 0.012, b[3], M.anodBlack, 0, H + 0.008, DKC + b[1], { r: 0.002, b: 0.001, part: part });
    });
    [-1, 1].forEach(function (sx) {
      K.pbox(g, 0.006, 0.012, dkd, M.anodBlack, sx * (dkw / 2 + 0.004), H + 0.008, DKC, { r: 0.002, b: 0.001, part: part });
    });
    // deck-local group : +Z is up
    const dk = new THREE.Group(); dk.position.set(0, DKY + 0.0012, DKC); dk.rotation.x = -Math.PI / 2; g.add(dk);
    const dkx = function (u) { return -dkw / 2 + u * dkw; };
    const dky = function (t) { return dkd / 2 - t * dkd; };
    // CEX coax ×4
    [0.13, 0.22, 0.31, 0.40].forEach(function (u) { coaxJack(dk, dkx(u), dky(0.115), 0, 0.0046, part, lod); });
    // red DIP switch bank ×8
    (function () {
      const cx = dkx(0.64), cy = dky(0.115);
      K.pbox(dk, 0.058, 0.018, 0.005, M.red, cx, cy, 0.0025, { r: 0.0015, b: 0.001, part: part });
      if (!lod) for (let i = 0; i < 8; i++) K.pbox(dk, 0.004, 0.008, 0.0035, M.whiteCable, cx - 0.023 + i * 0.0066, cy + 0.003, 0.0062, { r: 0.001, b: 0.0005, part: part, cast: false });
    })();
    // Host 9-pin D-Sub
    dsubH(dk, dkx(0.87), dky(0.115), 0, 0.040, 0.017, 5, part, lod);
    // AC power inlet : flange + housing + 4 pins + wire bail
    (function () {
      const cx = dkx(0.172), cy = dky(0.425);
      K.pbox(dk, 0.068, 0.060, 0.003, M.alu, cx, cy, 0.0014, { r: 0.002, b: 0.001, part: part });
      K.pbox(dk, 0.050, 0.042, 0.015, M.darkMetal, cx, cy, 0.0085, { r: 0.003, b: 0.0015, part: part });
      K.b(dk, 0.038, 0.030, 0.004, M.deep, cx, cy, 0.0162, { cast: false, part: part });
      [[-0.010, -0.0085], [0.010, -0.0085], [-0.010, 0.0085], [0.010, 0.0085]].forEach(function (p) {
        K.cyl(dk, 0.0028, 0.0028, 0.010, M.brass, cx + p[0], cy + p[1], 0.0185, { seg: 10, part: part });
      });
      if (!lod) {
        K.tube(dk, [[cx - 0.028, cy - 0.014, 0.002], [cx - 0.028, cy + 0.030, 0.014], [cx, cy + 0.034, 0.016], [cx + 0.028, cy + 0.030, 0.014], [cx + 0.028, cy - 0.014, 0.002]], 0.0018, M.steelBrite, { segLen: 0.02, radial: 8, part: part });
      }
    })();
    // N-type RF output
    nTypeFront(dk, dkx(0.48), dky(0.425), 0, part, lod, 0.86);
    // water OUT (blue) / IN (red) quick-disconnects
    waterFitting(dk, dkx(0.67), dky(0.425), 0, part, M.hoseBlue, lod);
    waterFitting(dk, dkx(0.80), dky(0.425), 0, part, M.hoseRed, lod);
    // User 25-pin D-Sub + PE ground stud
    dsubH(dk, dkx(0.19), dky(0.845), 0, 0.080, 0.024, 9, part, lod);
    groundStud(dk, dkx(0.52), dky(0.820), 0, part, lod);
    if (!lod) [[-0.24, -0.185], [0.24, -0.185], [-0.24, 0.185], [0.24, 0.185]].forEach(function (p) {
      hexBolt(dk, p[0], p[1], 0, 0.0022, 'z', part);
    });

    // sides : vent slots + fan guard + L bracket ; rear vent
    [-1, 1].forEach(function (sd) {
      const x = sd * (W / 2 + 0.0004);
      if (!lod) for (let i = 0; i < 8; i++) K.b(g, 0.0012, 0.0045, 0.22, M.deep, x + sd * 0.0002, 0.038 + i * 0.016, 0.060, { cast: false, part: part });
      fanGuard(g, sd * (W / 2 + 0.0012), H * 0.52, -0.140, 0.060, lod, part, { ry: sd > 0 ? Math.PI / 2 : -Math.PI / 2 });
      sideBracket(g, sd * W / 2, 0.010, 0, sd, part, { lod: lod, len: 0.38 });
    });
    if (!lod) for (let i = 0; i < 7; i++) K.b(g, W - 0.16, 0.0045, 0.0012, M.deep, 0, 0.060 + i * 0.016, -D / 2 - 0.0004, { cast: false, part: part });
    // top front labels + model decal
    K.decal(g, K.tex('warnSmallC'), 0.085, 0.028, -0.07, H + 0.0010, 0.188, { rx: -Math.PI / 2, part: part });
    K.decal(g, K.dynText('AE PARAMOUNT 3013 \u00B7 Lam 660-078399-105', { w: 700, h: 64, bg: '#1a1d20', color: '#e6eaed', size: 33, weight: '700', border: '#7d858c', borderW: 3 }), 0.185, 0.017, 0.130, H + 0.0032, 0.188, { rx: -Math.PI / 2, part: part });
    return g;
  }
  function paramountPorts(mx, my, mz) {
    return {
      rf: [mx - 0.010, my + 0.277, mz - 0.111],
      ac: [mx - 0.167, my + 0.277, mz - 0.112],
      w1: [mx + 0.086, my + 0.274, mz - 0.111],
      w2: [mx + 0.152, my + 0.274, mz - 0.111],
      cc: [mx - 0.161, my + 0.260, mz + 0.046]
    };
  }

  /* =========================================================
     early AE Paramount (Kiyo C / CX) v36 — brushed silver panel,
     real 3D 5-row louver slats, black Paramount badge plate,
     6 LED lenses, 9-pin D-Sub, recessed LCD + keys
     W 0.520 × H 0.216 × D 0.550, local origin bottom-centre
     ========================================================= */
  function paramountEarly(lod, part) {
    ensureMats();
    const g = new THREE.Group(); g.name = 'ParamountEarly';
    const W = 0.520, H = 0.216, D = 0.550, FZ = D / 2 + 0.010;
    const DW = W - 0.008, DH = H - 0.008;
    const fx = function (u) { return -DW / 2 + u * DW; };
    const fy = function (t) { return (H + DH) / 2 - t * DH; };
    const z0 = FZ + 0.0008;
    K.pbox(g, W, H, D, M.hvBody, 0, H / 2, 0, { r: 0.006, b: 0.003, part: part, name: 'EarlyParamountBody' });
    K.pbox(g, W - 0.006, H - 0.006, 0.010, M.brushedSilver, 0, H / 2, D / 2 + 0.005, { r: 0.003, b: 0.0015, part: part });
    K.decal(g, K.tex('paramountEarlyFaceV36'), DW, DH, 0, H / 2, z0, { part: part });
    // 5-row 3D louver bank
    (function () {
      const u0 = 0.062, u1 = 0.700, t0 = 0.095, t1 = 0.735;
      const cx = (fx(u0) + fx(u1)) / 2, cy = (fy(t0) + fy(t1)) / 2;
      const w = fx(u1) - fx(u0), h = fy(t0) - fy(t1);
      const fw = 0.005, fd = 0.008;
      K.pbox(g, w + fw * 2, fw, fd, M.brushedSilver, cx, cy + h / 2 + fw / 2, z0 + fd / 2, { r: 0.002, b: 0.001, part: part });
      K.pbox(g, w + fw * 2, fw, fd, M.brushedSilver, cx, cy - h / 2 - fw / 2, z0 + fd / 2, { r: 0.002, b: 0.001, part: part });
      K.pbox(g, fw, h, fd, M.brushedSilver, cx - w / 2 - fw / 2, cy, z0 + fd / 2, { r: 0.002, b: 0.001, part: part });
      K.pbox(g, fw, h, fd, M.brushedSilver, cx + w / 2 + fw / 2, cy, z0 + fd / 2, { r: 0.002, b: 0.001, part: part });
      const rows = 5, rh = h / rows, sw = w - 0.012;
      for (let i = 0; i < rows; i++) {
        const sy = cy - h / 2 + (i + 0.50) * rh;
        K.pbox(g, sw, 0.0060, rh * 0.84, M.brushedSilver, cx, sy, z0 + 0.0068, { r: 0.0018, b: 0.001, part: part, rx: 0.58, cast: false });
        K.b(g, sw, 0.0024, 0.0012, M.deep, cx, sy - rh * 0.27, z0 + 0.0036, { cast: false, part: part });
      }
    })();
    // black Paramount badge (bottom-left) + decal
    K.pbox(g, 0.120, 0.028, 0.004, M.anodBlack, fx(0.205), fy(0.845), z0 + 0.002, { r: 0.002, b: 0.001, part: part });
    K.decal(g, K.dynText('Paramount', { w: 512, h: 112, bg: '#0d0e10', color: '#e8862a', size: 58, weight: '800' }), 0.106, 0.022, fx(0.205), fy(0.845), z0 + 0.0044, { part: part });
    // LEDs ×6 + 9-pin D-Sub
    ['ledGreen', 'ledOff', 'ledAmber', 'ledOff', 'ledOff', 'ledOff'].forEach(function (mn, i) {
      ledLens(g, fx(0.742), fy(0.185 + i * 0.082), z0, mn, 0.0035, part, lod);
    });
    dsubV(g, fx(0.840), fy(0.812), z0, 0.016, 0.038, 5, part, lod);
    // recessed LCD + keys (bottom centre-left)
    lcdBox(g, fx(0.480), fy(0.820), z0, 0.070, 0.026, part, 'genLcdEarly', { lod: lod });
    keypad(g, fx(0.480), fy(0.820) - 0.0225, z0, 0.070, part, 4, lod);
    if (!lod) [[0.022, 0.09], [0.978, 0.09], [0.022, 0.92], [0.978, 0.92]].forEach(function (p) {
      rivet(g, fx(p[0]), fy(p[1]), z0, 'z', part, 0.0018);
    });
    // sides + rear vents
    [-1, 1].forEach(function (sd) {
      const x = sd * (W / 2 + 0.0004);
      if (!lod) for (let i = 0; i < 7; i++) K.b(g, 0.0012, 0.0042, 0.20, M.deep, x + sd * 0.0002, 0.040 + i * 0.015, 0.040, { cast: false, part: part });
      fanGuard(g, sd * (W / 2 + 0.0012), H * 0.52, -0.130, 0.056, lod, part, { ry: sd > 0 ? Math.PI / 2 : -Math.PI / 2 });
      sideBracket(g, sd * W / 2, 0.010, 0, sd, part, { lod: lod, len: 0.36 });
    });
    if (!lod) for (let i = 0; i < 6; i++) K.b(g, W - 0.16, 0.0042, 0.0012, M.deep, 0, 0.060 + i * 0.016, -D / 2 - 0.0004, { cast: false, part: part });
    K.decal(g, K.tex('warnSmallC'), 0.085, 0.028, fx(0.30), H + 0.0010, -0.175, { rx: -Math.PI / 2, part: part });
    K.decal(g, K.dynText('AE PARAMOUNT \u00B7 13.56 MHz RF GENERATOR', { w: 640, h: 64, bg: '#1a1d20', color: '#e6eaed', size: 32, weight: '700', border: '#7d858c', borderW: 3 }), 0.175, 0.017, 0.020, H + 0.0032, 0.160, { rx: -Math.PI / 2, part: part });
    return g;
  }
  function paramountEarlyPorts(mx, my, mz) {
    // rear connector area (RF / AC / water) so leads can exit from the back-right
    return {
      rf: [mx + 0.12, my + 0.06, mz - 0.275],
      w1: [mx - 0.12, my + 0.06, mz - 0.275],
      w2: [mx - 0.04, my + 0.06, mz - 0.275],
      pw: [mx - 0.20, my + 0.08, mz - 0.275],
      cc: [mx + 0.20, my + 0.12, mz - 0.275]
    };
  }

  /* =========================================================
     lead bundle helper : 5 parallel leads (RF coax, water OUT/IN,
     208 V harness, control cable) from per-lead stub to a trunk
     ========================================================= */
  function strandLeads(parent, part, lod, stubs, trunk, offsets) {
    if (lod) return;
    const mk = function (key, from) {
      const off = offsets[key];
      const pts = stubs[key].slice();
      for (let i = from; i < trunk.length; i++) pts.push([trunk[i][0] + (off ? off[0] : 0), trunk[i][1] + (off ? off[1] : 0), trunk[i][2]]);
      return pts;
    };
    const rfc = mk('rf', 0); K.tube(parent, rfc, 0.0155, M.cableBlack, { segLen: 0.05, radial: 12, part: part });
    const w1 = mk('w1', 2); K.tube(parent, w1, 0.0095, M.hoseBlue, { segLen: 0.05, radial: 10, part: part });
    ringsAt(parent, w1, 0.0102, 0.0022, M.steelBrite, [0.22, 0.78], { part: part, seg: 14 });
    const w2 = mk('w2', 3); K.tube(parent, w2, 0.0095, M.hoseRed, { segLen: 0.05, radial: 10, part: part });
    ringsAt(parent, w2, 0.0102, 0.0022, M.steelBrite, [0.22, 0.78], { part: part, seg: 14 });
    const pw = mk('pw', 2); K.tube(parent, pw, 0.0135, M.greySleeve, { segLen: 0.05, radial: 10, part: part });
    const cc = mk('cc', 4); K.tube(parent, cc, 0.0075, M.cableBlack, { segLen: 0.055, radial: 8, part: part });
    return true;
  }

  /* =========================================================
     1) 2300 Kiyo — simple smooth single-deck box RF cart + Apex 1513
     ========================================================= */
  function buildSimple(genRoot, ctx) {
    const lod = ctx.lod, CW = ctx.paint, out = ctx.out;
    const X0 = -0.66, X1 = -0.02, Z0 = 0.56, Z1 = 1.22;
    const cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2, W = X1 - X0, D = Z1 - Z0;
    const DECK_TOP = cartBase(genRoot, X0, X1, Z0, Z1, { lod: lod, paint: CW, deckY: 0.100, deckT: 0.018, inset: 0.068, insetZ: 0.080 });

    // single AE Apex 1513 (LVBP)
    const lvbp = new THREE.Group(); lvbp.name = 'GEN_LVBP'; genRoot.add(lvbp); out.genLvbp = lvbp;
    const MX = cx, MY = DECK_TOP, MZ = 0.800;
    const mod = apexModule(lod, 'lvbp'); mod.position.set(MX, MY, MZ); lvbp.add(mod);
    const P = apexPorts(MX, MY, MZ);
    const TR = [[cx + 0.16, 0.126, 1.168], [X1 + 0.040, 0.128, 1.135], [X1 + 0.046, 0.30, 1.06], [X1 + 0.036, 0.47, 0.85], [0.12, 0.46, 0.70], [0.18, 0.45, 0.56], [0.24, 0.45, 0.46], [0.32, 0.43, 0.34], [0.39, 0.42, 0.22], [0.435, 0.41, 0.10], [0.448, 0.41, 0.03]];
    strandLeads(lvbp, 'lvbp', lod, {
      rf: [P.rf, [P.rf[0], 0.128, 1.172], [TR[0][0], TR[0][1], TR[0][2]]],
      w1: [P.w1, [P.w1[0], 0.126, 1.196], [P.w1[0], 0.124, 1.186], [TR[0][0] + 0.02, TR[0][1] + 0.006, TR[0][2]]],
      w2: [P.w2, [P.w2[0], 0.126, 1.196], [P.w2[0], 0.124, 1.186], [P.w2[0] - 0.01, 0.122, 1.182], [TR[0][0] + 0.04, TR[0][1] - 0.006, TR[0][2]]],
      pw: [P.pw, [P.pw[0], 0.132, 1.200], [TR[0][0] - 0.02, TR[0][1] + 0.010, TR[0][2]]],
      cc: [P.cc, [P.cc[0], 0.118, 1.192], [P.cc[0], 0.110, 1.160], [TR[0][0] + 0.06, TR[0][1] - 0.012, TR[0][2]]]
    }, TR, { rf: [0, 0], w1: [0.014, 0.008], w2: [0.028, -0.004], pw: [-0.016, 0.012], cc: [0.042, -0.012] });

    const hvbp = new THREE.Group(); hvbp.name = 'GEN_HVBP'; genRoot.add(hvbp); out.genHvbp = hvbp;

    // cover : smooth rectangular single-deck sheet-metal box (no stair cutout)
    const cover = new THREE.Group(); cover.name = 'GENCover'; genRoot.add(cover); out.cover = cover;
    const Y0 = DECK_TOP, Y1 = 0.566, SH = Y1 - Y0, SHC = (Y0 + Y1) / 2, TH = 0.012;
    K.pbox(cover, TH, SH, D, CW, X0 + TH / 2, SHC, cz, { r: 0.005, b: 0.002, part: 'genCover', name: 'KiyoCoverL' });
    K.pbox(cover, TH, SH, D, CW, X1 - TH / 2, SHC, cz, { r: 0.005, b: 0.002, part: 'genCover', name: 'KiyoCoverR' });
    K.pbox(cover, W - 2 * TH, SH, TH, CW, cx, SHC, Z0 + TH / 2, { r: 0.005, b: 0.002, part: 'genCover' });
    K.pbox(cover, W - 2 * TH, SH, TH, CW, cx, SHC, Z1 - TH / 2, { r: 0.005, b: 0.002, part: 'genCover', name: 'KiyoCoverFront' });
    K.pbox(cover, W, TH, D, CW, cx, Y1 - TH / 2, cz, { r: 0.010, b: 0.004, part: 'genCover', name: 'KiyoCoverLid' });
    const FZ = Z1;
    // front centre slim U handle
    K.handle(cover, [cx, 0.255, FZ], [cx, 0.435, FZ], [0, 0, 1], 0.036, 0.008, M.steel);
    // v36 : two clean white-framed honeycomb intake cut-outs (fan behind mesh) flanking the handle
    [-0.185, 0.185].forEach(function (dx) {
      intakeGrille(cover, cx + dx, 0.345, FZ, 0.130, 0.230, { frameMat: CW, fw: 0.006, bolts: false, slats: lod ? 0 : 8, part: 'genCover' });
    });
    // lid vent band (perforated sheet, framed) + seam + raised rear step lid
    const lv = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.15), K.perfMat('genPerfHoles', 1.5, 0.64));
    lv.rotation.x = -Math.PI / 2; lv.position.set(cx, Y1 + 0.0012, cz - 0.06); lv.userData.part = 'genCover'; lv.castShadow = false; cover.add(lv);
    K.b(cover, 0.36, 0.004, 0.15, M.innerDark, cx, Y1 - 0.001, cz - 0.06, { cast: false, part: 'genCover' });
    K.pbox(cover, W - 0.02, 0.010, 0.24, CW, cx, Y1 + 0.005, Z0 + 0.135, { r: 0.004, b: 0.002, part: 'genCover', name: 'KiyoTopStep' });
    seamZ(cover, W - 0.03, 0.0022, cx, Y1 - 0.030, FZ + 0.001, 'genCover');
    // v36 panel seams (thin shadow gaps) + slim lid hinges
    seamZ(cover, 0.0022, SH - 0.050, X0 + 0.030, SHC - 0.010, FZ + 0.001, 'genCover');
    seamZ(cover, 0.0022, SH - 0.050, X1 - 0.030, SHC - 0.010, FZ + 0.001, 'genCover');
    [cx - 0.195, cx + 0.195].forEach(function (hx) {
      K.pbox(cover, 0.024, 0.009, 0.009, M.steelDark, hx, Y1 - 0.030, FZ + 0.005, { r: 0.002, b: 0.001, part: 'genCover' });
      K.cyl(cover, 0.0036, 0.0036, 0.026, M.steel, hx, Y1 - 0.030, FZ + 0.009, { rz: Math.PI / 2, seg: 8, part: 'genCover', cast: false });
    });
    // labels (compact, real sticker scale)
    K.decal(cover, K.tex('lamKiyo'), 0.110, 0.024, cx + 0.18, 0.165, FZ + 0.001, { part: 'genCover' });
    K.decal(cover, K.tex('labelStrip'), 0.080, 0.020, cx - 0.18, 0.165, FZ + 0.001, { part: 'genCover' });
    K.decal(cover, K.tex('warnSmallC'), 0.072, 0.024, cx - 0.19, 0.488, FZ + 0.001, { part: 'genCover' });
    K.decal(cover, K.dynText('GEN COVER \u00B7 2300 KIYO', { w: 640, h: 72, bg: '#22262a', color: '#eef1f4', size: 38, weight: '800', border: '#8b939b', borderW: 4 }), 0.160, 0.018, cx + 0.17, 0.490, FZ + 0.001, { part: 'genCover' });
    if (!lod) {
      for (let i = 0; i < 6; i++) {
        const bx = cx - 0.27 + i * 0.108;
        hexBolt(cover, bx, 0.132, FZ + 0.002, 0.0031, 'z', 'genCover');
        hexBolt(cover, bx, 0.544, FZ + 0.002, 0.0031, 'z', 'genCover');
        hexBolt(cover, bx, Y1 + 0.013, Z0 + 0.135 + 0.09, 0.0030, 'y', 'genCover');
      }
      [0.132, 0.544].forEach(function (by) {
        hexBolt(cover, X0 + 0.010, by, FZ + 0.002, 0.0031, 'z', 'genCover');
        hexBolt(cover, X1 - 0.010, by, FZ + 0.002, 0.0031, 'z', 'genCover');
      });
      // side-wall hex bolt perimeter (left / right faces) + perforated band
      [0.14, 0.50].forEach(function (by) {
        [Z0 + 0.06, Z1 - 0.06, cz - 0.12, cz + 0.12].forEach(function (bz) {
          hexBolt(cover, X0 - 0.001, by, bz, 0.0030, '-x', 'genCover');
          hexBolt(cover, X1 + 0.001, by, bz, 0.0030, 'x', 'genCover');
        });
      });
    }
    // perforated side bands (dark backing + white perf sheet) + side labels
    [-1, 1].forEach(function (sd) {
      const fx0 = sd < 0 ? X0 - 0.0012 : X1 + 0.0012;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.13), K.perfMat('genPerfHoles', 1.08, 0.55));
      m.position.set(fx0, 0.315, cz + 0.10); m.rotation.y = sd > 0 ? Math.PI / 2 : -Math.PI / 2; m.userData.part = 'genCover'; m.castShadow = false; cover.add(m);
      K.decal(cover, K.tex('warnSmallC'), 0.062, 0.022, fx0 + sd * 0.001, 0.215, cz - 0.12, { ry: sd > 0 ? Math.PI / 2 : -Math.PI / 2, part: 'genCover' });
    });
    // rear cable grommet + corrugated feed cable (rear-left)
    K.cyl(cover, 0.018, 0.020, 0.016, M.black, X0 + 0.12, 0.175, Z0 + 0.001, { rx: Math.PI / 2, seg: lod ? 10 : 16, part: 'genCover' });
    K.torus(cover, 0.018, 0.0032, M.steelDark, X0 + 0.12, 0.175, Z0 - 0.001, { seg: lod ? 12 : 18, tub: 5, part: 'genCover', cast: false });
    // small slim front latch + lock cylinder
    K.pbox(cover, 0.026, 0.016, 0.006, M.steelDark, cx, 0.132, FZ + 0.004, { r: 0.002, b: 0.001, part: 'genCover' });
    K.cyl(cover, 0.007, 0.007, 0.006, M.steel, cx + 0.045, 0.132, FZ + 0.004, { rx: Math.PI / 2, seg: 12, part: 'genCover', cast: false });
    K.b(cover, 0.002, 0.009, 0.002, M.deep, cx + 0.045, 0.132, FZ + 0.0075, { cast: false, part: 'genCover' });

    out.genCallout = { p: [cx, 0.36, 1.235], t: 'GEN Cover (2300 Kiyo RF 카트)', s: '단층 흰 판금 RF 카트 · 캐스터 4 · AE Apex 1513 ×1' };
    out.genFocusHint = 'simple';
  }

  /* =========================================================
     2) Versys Kiyo45 — twin vertical AC/power boxes + small low wheeled RF cart
     ========================================================= */
  function sidePod(parent, opts) {
    const cx = opts.cx, cz = opts.cz, w = opts.w, d = opts.d, y0 = opts.y0, y1 = opts.y1;
    const paint = opts.paint, lod = opts.lod;
    const h = y1 - y0, FZ = cz + d / 2;
    const CW = paint;
    K.pbox(parent, w - 0.02, 0.05, d - 0.02, M.steelDark, cx, 0.025, cz, { r: 0.008, b: 0.003, part: 'genCover' });
    K.pbox(parent, w, h - 0.06, d, CW, cx, (0.05 + y1) / 2, cz, { r: 0.014, b: 0.006, part: 'genCover', name: 'SideAcPod' });
    K.pbox(parent, w + 0.012, 0.022, d + 0.012, CW, cx, y1 + 0.008, cz, { r: 0.008, b: 0.004, part: 'genCover' });
    // top vent grille
    const tv = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.06, d - 0.14), K.perfMat('genVent', 1, 2));
    tv.rotation.x = -Math.PI / 2; tv.position.set(cx, y1 + 0.0198, cz); tv.userData.part = 'genCover'; tv.castShadow = false; parent.add(tv);
    // front open breaker / contactor bay (slim sheet-metal lip frame)
    const bx = cx, bw = w - 0.05, bh = h * 0.50, by = y0 + 0.115 + bh / 2, bz = FZ + 0.001;
    K.b(parent, bw, bh, 0.004, M.innerDark, bx, by, bz - 0.003, { cast: false, part: 'genCover' });
    K.pbox(parent, bw + 0.020, 0.009, 0.008, CW, bx, by + bh / 2 + 0.0045, bz + 0.003, { r: 0.002, b: 0.001, part: 'genCover' });
    K.pbox(parent, bw + 0.020, 0.009, 0.008, CW, bx, by - bh / 2 - 0.0045, bz + 0.003, { r: 0.002, b: 0.001, part: 'genCover' });
    [-1, 1].forEach(function (s) { K.pbox(parent, 0.009, bh + 0.018, 0.008, CW, bx + s * (bw / 2 + 0.0045), by, bz + 0.003, { r: 0.002, b: 0.001, part: 'genCover' }); });
    // DIN rail + slim breakers row (toggle levers)
    K.pbox(parent, bw - 0.02, 0.008, 0.008, M.steel, bx, by + bh * 0.24, bz + 0.006, { r: 0.002, b: 0.001, part: 'genCover', cast: false });
    const nb = opts.variant === 'right' ? 3 : 4;
    for (let i = 0; i < nb; i++) {
      const bxx = bx - bw * 0.34 + i * (bw * 0.68 / Math.max(1, nb - 1));
      K.pbox(parent, 0.025, 0.050, 0.018, M.steelDark, bxx, by + bh * 0.24 + 0.008, bz + 0.013, { r: 0.003, b: 0.0015, part: 'genCover' });
      K.pbox(parent, 0.010, 0.022, 0.010, M.navy, bxx, by + bh * 0.24 + 0.016, bz + 0.025, { r: 0.002, b: 0.0012, part: 'genCover', rx: 0.25 });
    }
    // contactor block(s) + terminal strip + wires
    K.pbox(parent, bw * 0.70, 0.054, 0.026, M.dark, bx, by - bh * 0.14, bz + 0.014, { r: 0.004, b: 0.002, part: 'genCover' });
    K.pbox(parent, bw * 0.58, 0.020, 0.018, M.dark, bx, by - bh * 0.14, bz + 0.032, { r: 0.003, b: 0.0015, part: 'genCover' });
    if (!lod) {
      K.pbox(parent, bw * 0.78, 0.022, 0.016, M.aluDark, bx, by - bh * 0.37, bz + 0.009, { r: 0.003, b: 0.0015, part: 'genCover' });
      [[-0.016, M.redCable], [0.000, M.rubber], [0.016, M.yellow]].forEach(function (wdef) {
        const wxx = bx + wdef[0];
        K.tube(parent, [[wxx, by - bh * 0.31, bz + 0.020], [wxx + 0.003, by - bh * 0.41, bz + 0.016], [wxx + 0.009, by - bh * 0.49, bz + 0.010]], 0.0042, wdef[1], { segLen: 0.04, radial: 8, part: 'genCover' });
      });
    }
    // label plate + warning sticker + Lam logo (compact scale)
    K.decal(parent, K.dynText(opts.label, { w: 512, h: 112, bg: '#23282d', color: '#f1f4f6', size: 58, weight: '800', border: '#8b939b', borderW: 6 }), bw * 0.70, 0.032, bx, y1 - 0.066, bz + 0.002, { part: 'genCover' });
    K.decal(parent, K.tex('warnSmallC'), 0.064, 0.023, bx, y0 + 0.070, bz + 0.002, { part: 'genCover' });
    K.decal(parent, K.tex('lamKiyo'), 0.078, 0.018, bx, y0 + 0.038, bz + 0.002, { part: 'genCover' });
    // outer-side vent panel (v35: framed perforated band + hex bolts + service label + grommet)
    const sv = new THREE.Mesh(new THREE.PlaneGeometry(d * 0.56, h * 0.42), K.perfMat('genPerfHoles', 1.4, 1.0));
    const sd = opts.side;
    const sx = cx + sd * (w / 2 + 0.0008);
    sv.position.set(sx, y0 + h * 0.55, cz); sv.rotation.y = sd > 0 ? Math.PI / 2 : -Math.PI / 2;
    sv.userData.part = 'genCover'; parent.add(sv);
    if (!lod) {
      [y1 - 0.015, y0 + 0.045].forEach(function (by) {
        [cx - w * 0.30, cx, cx + w * 0.30].forEach(function (bx) { hexBolt(parent, bx, by, FZ + 0.002, 0.0031, 'z', 'genCover'); });
      });
      [cx - w * 0.30, cx + w * 0.30].forEach(function (bx) {
        hexBolt(parent, bx, y0 + h * 0.44, FZ + 0.002, 0.0031, 'z', 'genCover');
        hexBolt(parent, bx, y0 + h * 0.42, FZ + 0.002, 0.0031, 'z', 'genCover');
      });
      [cz - d * 0.30, cz + d * 0.30].forEach(function (bz) {
        [0.09, y1 - 0.06].forEach(function (by) {
          hexBolt(parent, sx + sd * 0.001, by, bz, 0.0029, sd > 0 ? 'x' : '-x', 'genCover');
        });
      });
    }
    // side-label + slim cable grommet on the outer wall
    K.decal(parent, K.dynText(opts.label + ' \u00B7 208 V', { w: 512, h: 96, bg: '#22262a', color: '#eef1f4', size: 48, weight: '800', border: '#8b939b', borderW: 4 }), 0.104, 0.019, sx + sd * 0.002, y0 + 0.10, cz - d * 0.24, { ry: sd > 0 ? Math.PI / 2 : -Math.PI / 2, part: 'genCover' });
    K.cyl(parent, 0.016, 0.018, 0.016, M.black, sx + sd * 0.003, y0 + 0.115, cz + d * 0.26, { rz: Math.PI / 2, seg: lod ? 10 : 16, part: 'genCover' });
    K.torus(parent, 0.016, 0.0032, M.steelDark, sx + sd * 0.008, y0 + 0.115, cz + d * 0.26, { ry: Math.PI / 2, seg: lod ? 12 : 18, tub: 5, part: 'genCover', cast: false });
  }

  function buildSidepods(genRoot, ctx) {
    const lod = ctx.lod, CW = ctx.paint, out = ctx.out;
    // twin vertical AC / power distribution boxes (always visible)
    sidePod(genRoot, { cx: -0.68, cz: 0.92, w: 0.20, d: 0.58, y0: 0, y1: 0.74, paint: CW, lod: lod, label: 'AC DIST', variant: 'left', side: -1 });
    sidePod(genRoot, { cx: 0.27, cz: 0.92, w: 0.20, d: 0.58, y0: 0, y1: 0.74, paint: CW, lod: lod, label: 'POWER', variant: 'right', side: 1 });

    // small low wheeled RF cart between them
    const X0 = -0.50, X1 = 0.10, Z0 = 0.56, Z1 = 1.28;   // gap between pods is x -0.58..0.17
    const cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2, W = X1 - X0, D = Z1 - Z0;
    const DECK_TOP = cartBase(genRoot, X0, X1, Z0, Z1, { lod: lod, paint: CW, deckY: 0.100, deckT: 0.018, inset: 0.062, insetZ: 0.075 });

    const lvbp = new THREE.Group(); lvbp.name = 'GEN_LVBP'; genRoot.add(lvbp); out.genLvbp = lvbp;
    const MX = cx, MY = DECK_TOP, MZ = 0.884;
    const mod = apexModule(lod, 'lvbp'); mod.position.set(MX, MY, MZ); lvbp.add(mod);
    const P = apexPorts(MX, MY, MZ);
    const TR = [[cx + 0.15, 0.126, 1.236], [X1 + 0.034, 0.130, 1.20], [X1 + 0.042, 0.30, 1.10], [X1 + 0.038, 0.47, 0.88], [X1 + 0.030, 0.49, 0.72], [0.20, 0.46, 0.58], [0.26, 0.45, 0.47], [0.33, 0.43, 0.35], [0.39, 0.42, 0.22], [0.435, 0.41, 0.10], [0.448, 0.41, 0.03]];
    strandLeads(lvbp, 'lvbp', lod, {
      rf: [P.rf, [P.rf[0], 0.128, 1.240], [TR[0][0], TR[0][1], TR[0][2]]],
      w1: [P.w1, [P.w1[0], 0.126, 1.262], [P.w1[0], 0.124, 1.252], [TR[0][0] + 0.02, TR[0][1] + 0.006, TR[0][2]]],
      w2: [P.w2, [P.w2[0], 0.126, 1.262], [P.w2[0], 0.124, 1.252], [P.w2[0] - 0.01, 0.122, 1.248], [TR[0][0] + 0.04, TR[0][1] - 0.006, TR[0][2]]],
      pw: [P.pw, [P.pw[0], 0.132, 1.268], [TR[0][0] - 0.02, TR[0][1] + 0.010, TR[0][2]]],
      cc: [P.cc, [P.cc[0], 0.118, 1.258], [P.cc[0], 0.110, 1.230], [TR[0][0] + 0.06, TR[0][1] - 0.012, TR[0][2]]]
    }, TR, { rf: [0, 0], w1: [0.014, 0.008], w2: [0.028, -0.004], pw: [-0.016, 0.012], cc: [0.042, -0.012] });

    const hvbp = new THREE.Group(); hvbp.name = 'GEN_HVBP'; genRoot.add(hvbp); out.genHvbp = hvbp;

    // low single-deck cover with front perforated grille
    const cover = new THREE.Group(); cover.name = 'GENCover'; genRoot.add(cover); out.cover = cover;
    const Y0 = DECK_TOP, Y1 = 0.452, SH = Y1 - Y0, SHC = (Y0 + Y1) / 2, TH = 0.012;
    const FZ = Z1;
    K.pbox(cover, TH, SH, D, CW, X0 + TH / 2, SHC, cz, { r: 0.005, b: 0.002, part: 'genCover', name: 'K45CoverL' });
    K.pbox(cover, TH, SH, D, CW, X1 - TH / 2, SHC, cz, { r: 0.005, b: 0.002, part: 'genCover', name: 'K45CoverR' });
    K.pbox(cover, W - 2 * TH, SH, TH, CW, cx, SHC, Z0 + TH / 2, { r: 0.005, b: 0.002, part: 'genCover' });
    K.pbox(cover, W - 2 * TH, SH, TH, CW, cx, SHC, FZ - TH / 2, { r: 0.005, b: 0.002, part: 'genCover', name: 'K45CoverFront' });
    K.pbox(cover, W, TH, D, CW, cx, Y1 - TH / 2, cz, { r: 0.008, b: 0.003, part: 'genCover', name: 'K45CoverLid' });
    // front perforated grille (v36: white-framed perf band + clean honeycomb intake above)
    const GW = 0.42, GH = 0.185, GY = 0.262;
    perfBand(cover, cx, GY, FZ, GW, GH, 'genCover', { frame: true, frameMat: CW, fw: 0.006 });
    intakeGrille(cover, cx, 0.378, FZ, GW, 0.050, { frameMat: CW, slats: lod ? 0 : 3, fw: 0.006, part: 'genCover' });
    // lid top slim handle + seam + raised rear step lid + latch
    K.handle(cover, [cx - 0.065, Y1, cz], [cx + 0.065, Y1, cz], [0, 1, 0], 0.030, 0.007, M.steel);
    K.pbox(cover, W - 0.02, 0.010, 0.18, CW, cx, Y1 + 0.005, Z0 + 0.105, { r: 0.004, b: 0.002, part: 'genCover', name: 'K45TopStep' });
    seamZ(cover, W - 0.03, 0.0022, cx, Y1 - 0.026, FZ + 0.001, 'genCover');
    seamZ(cover, 0.0022, SH - 0.045, X0 + 0.028, SHC - 0.010, FZ + 0.001, 'genCover');
    seamZ(cover, 0.0022, SH - 0.045, X1 - 0.028, SHC - 0.010, FZ + 0.001, 'genCover');
    K.pbox(cover, 0.026, 0.015, 0.006, M.steelDark, cx, 0.128, FZ + 0.004, { r: 0.002, b: 0.001, part: 'genCover' });
    K.cyl(cover, 0.007, 0.007, 0.006, M.steel, cx + 0.045, 0.128, FZ + 0.004, { rx: Math.PI / 2, seg: 12, part: 'genCover', cast: false });
    K.decal(cover, K.tex('lamKiyo'), 0.100, 0.022, cx - 0.16, 0.142, FZ + 0.001, { part: 'genCover' });
    K.decal(cover, K.tex('labelStrip'), 0.074, 0.019, cx + 0.17, 0.142, FZ + 0.001, { part: 'genCover' });
    K.decal(cover, K.tex('warnSmallC'), 0.070, 0.023, cx - 0.165, 0.425, FZ + 0.001, { part: 'genCover' });
    K.decal(cover, K.dynText('KIYO45 RF CART', { w: 512, h: 72, bg: '#22262a', color: '#eef1f4', size: 40, weight: '800', border: '#8b939b', borderW: 4 }), 0.128, 0.018, cx + 0.165, 0.425, FZ + 0.001, { part: 'genCover' });
    if (!lod) {
      [0.140, 0.425].forEach(function (by) {
        [cx - 0.262, cx - 0.215, cx + 0.215, cx + 0.262].forEach(function (bx) {
          hexBolt(cover, bx, by, FZ + 0.002, 0.0029, 'z', 'genCover');
        });
      });
      [Z0 + 0.06, Z1 - 0.06].forEach(function (bz) {
        hexBolt(cover, X0 - 0.001, 0.16, bz, 0.0027, '-x', 'genCover');
        hexBolt(cover, X1 + 0.001, 0.16, bz, 0.0027, 'x', 'genCover');
        hexBolt(cover, X0 - 0.001, 0.42, bz, 0.0027, '-x', 'genCover');
        hexBolt(cover, X1 + 0.001, 0.42, bz, 0.0027, 'x', 'genCover');
      });
    }
    // rear cable grommet (slim)
    K.cyl(cover, 0.015, 0.017, 0.014, M.black, cx - 0.20, 0.175, Z0 + 0.001, { rx: Math.PI / 2, seg: lod ? 10 : 16, part: 'genCover' });
    out.genCallout = { p: [cx, 0.36, 1.290], t: 'GEN Cover (Kiyo45 AC 타워 + 소형 RF 카트)', s: '좌·우 수직 AC/배전 타워 ×2 + 중앙 소형 RF 카트(Apex 1513)' };
    out.genFocusHint = 'sidepods';
  }

  /* =========================================================
     3) Kiyo C / CX — sloped-front white caster cart + vertical control rack
     ========================================================= */
  function buildSloped(genRoot, ctx) {
    const lod = ctx.lod, CW = ctx.paint, out = ctx.out;
    const X0 = -0.66, X1 = -0.02, Z0 = 0.56, Z1 = 1.26;
    const cx = (X0 + X1) / 2, W = X1 - X0;
    const DECK_TOP = cartBase(genRoot, X0, X1, Z0, Z1, { lod: lod, paint: CW, deckY: 0.100, deckT: 0.018, inset: 0.075, insetZ: 0.085 });

    // interior : Apex 1513 (LVBP) / early Paramount (HVBP)
    const lvbp = new THREE.Group(); lvbp.name = 'GEN_LVBP'; genRoot.add(lvbp); out.genLvbp = lvbp;
    const HVBPg = new THREE.Group(); HVBPg.name = 'GEN_HVBP'; genRoot.add(HVBPg); out.genHvbp = HVBPg;
    const MX = cx, MY = DECK_TOP, MZ = 0.780;
    const modA = apexModule(lod, 'lvbp'); modA.position.set(MX, MY, MZ); lvbp.add(modA);
    const PA = apexPorts(MX, MY, MZ);
    const TR = [[cx + 0.15, 0.126, 1.070], [X1 + 0.036, 0.128, 1.03], [X1 + 0.042, 0.30, 0.95], [X1 + 0.034, 0.47, 0.82], [0.14, 0.46, 0.68], [0.18, 0.45, 0.56], [0.24, 0.45, 0.46], [0.32, 0.43, 0.34], [0.39, 0.42, 0.22], [0.435, 0.41, 0.10], [0.448, 0.41, 0.03]];
    strandLeads(lvbp, 'lvbp', lod, {
      rf: [PA.rf, [PA.rf[0], 0.128, 1.060], [TR[0][0], TR[0][1], TR[0][2]]],
      w1: [PA.w1, [PA.w1[0], 0.126, 1.052], [PA.w1[0], 0.124, 1.044], [TR[0][0] + 0.02, TR[0][1] + 0.006, TR[0][2]]],
      w2: [PA.w2, [PA.w2[0], 0.126, 1.052], [PA.w2[0], 0.124, 1.044], [PA.w2[0] - 0.01, 0.122, 1.040], [TR[0][0] + 0.04, TR[0][1] - 0.006, TR[0][2]]],
      pw: [PA.pw, [PA.pw[0], 0.132, 1.050], [TR[0][0] - 0.02, TR[0][1] + 0.010, TR[0][2]]],
      cc: [PA.cc, [PA.cc[0], 0.118, 1.046], [PA.cc[0], 0.110, 1.020], [TR[0][0] + 0.06, TR[0][1] - 0.012, TR[0][2]]]
    }, TR, { rf: [0, 0], w1: [0.014, 0.008], w2: [0.028, -0.004], pw: [-0.016, 0.012], cc: [0.042, -0.012] });

    const modB = paramountEarly(lod, 'hvbp'); modB.position.set(MX, MY, 0.790); HVBPg.add(modB);
    const PB = paramountEarlyPorts(MX, MY, 0.790);
    if (!lod) {
      // early Paramount has its connectors at the rear → route the leads around the right side
      K.tube(HVBPg, [PB.rf, [PB.rf[0] + 0.06, 0.16, 0.50], [X1 + 0.04, 0.20, 0.60], [X1 + 0.04, 0.36, 0.76], [0.20, 0.45, 0.60], [0.27, 0.45, 0.46], [0.34, 0.43, 0.34], [0.39, 0.42, 0.22], [0.435, 0.41, 0.10], [0.448, 0.41, 0.03]], 0.0155, M.cableBlack, { segLen: 0.05, radial: 12, part: 'hvbp' });
      K.tube(HVBPg, [PB.w1, [PB.w1[0], 0.15, 0.50], [X1 - 0.02, 0.18, 0.58], [X1 + 0.04, 0.33, 0.76], [0.22, 0.46, 0.62], [0.27, 0.45, 0.47], [0.34, 0.43, 0.35], [0.39, 0.42, 0.22], [0.435, 0.41, 0.10], [0.448, 0.41, 0.03]], 0.0105, M.clearTube, { segLen: 0.05, radial: 10, part: 'hvbp' });
      K.tube(HVBPg, [PB.w2, [PB.w2[0], 0.15, 0.50], [X1 - 0.04, 0.17, 0.58], [X1 + 0.05, 0.31, 0.78], [0.24, 0.47, 0.64], [0.28, 0.45, 0.48], [0.34, 0.43, 0.35], [0.39, 0.42, 0.22], [0.435, 0.41, 0.10], [0.448, 0.41, 0.03]], 0.0105, M.clearTube, { segLen: 0.05, radial: 10, part: 'hvbp' });
      K.tube(HVBPg, [PB.pw, [PB.pw[0], 0.14, 0.50], [X1 + 0.05, 0.28, 0.72], [0.14, 0.46, 0.60], [0.22, 0.45, 0.48], [0.31, 0.43, 0.35], [0.39, 0.42, 0.22], [0.435, 0.41, 0.10], [0.448, 0.41, 0.03]], 0.0135, M.greySleeve, { segLen: 0.05, radial: 10, part: 'hvbp' });
      K.tube(HVBPg, [PB.cc, [PB.cc[0], 0.18, 0.52], [X1 + 0.03, 0.34, 0.80], [0.24, 0.45, 0.62], [0.29, 0.45, 0.47], [0.35, 0.43, 0.35], [0.39, 0.42, 0.22], [0.435, 0.41, 0.10], [0.448, 0.41, 0.03]], 0.0075, M.cableBlack, { segLen: 0.055, radial: 8, part: 'hvbp' });
    }

    // cover : trapezoid sloped-front cart shell
    const cover = new THREE.Group(); cover.name = 'GENCover'; genRoot.add(cover); out.cover = cover;
    const TOPY = 0.566, SLZ = 1.04;
    const dy = TOPY - DECK_TOP, dz = Z1 - SLZ;
    const L = Math.sqrt(dy * dy + dz * dz);
    const ang = -Math.atan2(dz, dy);
    const fcy = (DECK_TOP + TOPY) / 2, fcz = (Z1 + SLZ) / 2;
    const SH = TOPY - DECK_TOP, SHC = (DECK_TOP + TOPY) / 2, TH = 0.012;
    const prof = [[Z0, DECK_TOP], [Z1, DECK_TOP], [SLZ, TOPY], [Z0, TOPY]];
    plateYZ(cover, prof, TH, CW, X0 + TH / 2, { part: 'genCover', b: 0.002 });
    plateYZ(cover, prof, TH, CW, X1 - TH / 2, { part: 'genCover', b: 0.002 });
    K.pbox(cover, W - 2 * TH, SH, TH, CW, cx, SHC, Z0 + TH / 2, { r: 0.004, b: 0.002, part: 'genCover' });
    K.pbox(cover, W - 2 * TH, L, TH, CW, cx, fcy, fcz, { r: 0.006, b: 0.002, rx: ang, part: 'genCover', name: 'GcSlopedFace' });
    K.pbox(cover, W, TH, SLZ - Z0, CW, cx, TOPY - TH / 2, (Z0 + SLZ) / 2, { r: 0.008, b: 0.003, part: 'genCover', name: 'GcTopLid' });
    // slope face details : framed perforated band + label + seam (v35)
    const nY = Math.sin(-ang), nZ = Math.cos(ang);   // outward normal of the sloped face (0, 0.434, 0.901)
    const slY = fcy + nY * 0.0075, slZ = fcz + nZ * 0.0075;
    function onSlope(ux, uy, off) {
      // local slope frame : ux along +X, uy along up-slope, off along the outward normal
      const tx = 0, ty = Math.cos(ang), tz = Math.sin(ang);
      return [cx + ux, fcy + ty * uy + nY * off, fcz + tz * uy + nZ * off];
    }
    (function () {
      const gw = 0.30, gh = 0.225;
      const p = onSlope(0, 0.055, 0.0078);
      const gv = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh), K.perfMat('genPerfHoles', 1.25, 0.95));
      gv.position.set(p[0], p[1], p[2]); gv.rotation.x = ang; gv.userData.part = 'genCover'; gv.castShadow = false; cover.add(gv);
      // slim white frame strips around the sloped perf band
      [[0, gh / 2 + 0.003, gw + 0.012, 0.006], [0, -gh / 2 - 0.003, gw + 0.012, 0.006]].forEach(function (s) {
        const q = onSlope(0, 0.055 + s[1], 0.010);
        K.pbox(cover, s[2], s[3], 0.008, CW, q[0], q[1], q[2], { rx: ang, r: 0.002, b: 0.001, part: 'genCover' });
      });
      [-gw / 2 - 0.003, gw / 2 + 0.003].forEach(function (ux) {
        const q = onSlope(ux, 0.055, 0.010);
        K.pbox(cover, 0.006, gh, 0.008, CW, q[0], q[1], q[2], { rx: ang, r: 0.002, b: 0.001, part: 'genCover' });
      });
      if (!lod) {
        [[-gw / 2 - 0.016, gh / 2 + 0.014], [gw / 2 + 0.016, gh / 2 + 0.014], [-gw / 2 - 0.016, -gh / 2 - 0.014], [gw / 2 + 0.016, -gh / 2 - 0.014]].forEach(function (c) {
          const q = onSlope(c[0], 0.055 + c[1], 0.011);
          const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0048, 0.0048, 0.0022, 6), M.hexStainless);
          hexMats(); m.position.set(q[0], q[1], q[2]); m.rotation.x = Math.PI / 2 + ang; m.castShadow = false; m.userData.part = 'genCover'; cover.add(m);
        });
      }
    })();
    const lbP = onSlope(-0.060, -0.140, 0.008);
    const lb = K.decal(cover, K.tex('lamKiyo'), 0.115, 0.026, lbP[0], lbP[1], lbP[2], { part: 'genCover' });
    lb.rotation.x = ang;
    const lsP = onSlope(0.135, -0.140, 0.008);
    const ls = K.decal(cover, K.tex('warnSmallC'), 0.072, 0.024, lsP[0], lsP[1], lsP[2], { part: 'genCover' });
    ls.rotation.x = ang;
    const ls2P = onSlope(-0.045, -0.195, 0.008);
    const ls2 = K.decal(cover, K.dynText('KIYO C \u00B7 GEN CART', { w: 512, h: 64, bg: '#22262a', color: '#eef1f4', size: 38, weight: '800', border: '#8b939b', borderW: 4 }), 0.130, 0.017, ls2P[0], ls2P[1], ls2P[2], { part: 'genCover' });
    ls2.rotation.x = ang;
    // slim front latch + lock cylinder + top lid seam + slim hinges
    K.pbox(cover, 0.028, 0.016, 0.006, M.steelDark, cx, 0.128, 1.258, { r: 0.002, b: 0.001, part: 'genCover' });
    K.cyl(cover, 0.0068, 0.0068, 0.006, M.steel, cx + 0.045, 0.128, 1.258, { rx: Math.PI / 2, seg: 12, part: 'genCover', cast: false });
    seamZ(cover, W - 0.04, 0.0022, cx, TOPY - 0.030, Z0 + 0.030 + 0.001, 'genCover');
    [cx - 0.19, cx + 0.19].forEach(function (hx) {
      K.pbox(cover, 0.024, 0.008, 0.009, M.steelDark, hx, TOPY - 0.012, SLZ - 0.010, { r: 0.002, b: 0.001, part: 'genCover' });
    });
    if (!lod) {
      [X0, X1].forEach(function (bx) {
        const ax = bx < cx ? '-x' : 'x';
        [[0.15, 0.60], [0.15, 0.90], [0.15, 1.20], [0.50, 0.60], [0.50, 0.92], [0.50, 1.20], [0.30, 0.60], [0.30, 0.90], [0.30, 1.20]].forEach(function (p) {
          hexBolt(cover, bx + (bx < cx ? -0.001 : 0.001), p[0], p[1], 0.0028, ax, 'genCover');
        });
      });
      [[cx - 0.28, 0.62], [cx + 0.28, 0.62], [cx - 0.28, 0.90], [cx + 0.28, 0.90], [cx - 0.28, 1.01], [cx + 0.28, 1.01]].forEach(function (b) {
        hexBolt(cover, b[0], TOPY + 0.001, b[1], 0.0030, 'y', 'genCover');
      });
    }
    // left-side slim cable grommet + feed cable
    K.cyl(cover, 0.016, 0.018, 0.016, M.black, X0 - 0.003, 0.22, 0.98, { rz: Math.PI / 2, seg: lod ? 10 : 16, part: 'genCover' });
    K.torus(cover, 0.016, 0.0032, M.steelDark, X0 - 0.007, 0.22, 0.98, { ry: Math.PI / 2, seg: lod ? 12 : 18, tub: 5, part: 'genCover', cast: false });

    // ---- separate thin vertical control rack (XPV559 style) on the right ----
    const rk = new THREE.Group(); rk.name = 'ControlRack'; genRoot.add(rk);
    const RX = 0.37, RW = 0.14, RD = 0.18, RZ = 0.68, RY0 = 0.02, RY1 = 0.92;
    K.pbox(rk, RW, RY1 - RY0, RD, CW, RX, (RY0 + RY1) / 2, RZ, { r: 0.012, b: 0.005, part: 'cb', name: 'Xpv559Rack' });
    K.pbox(rk, RW + 0.012, 0.022, RD + 0.012, CW, RX, RY1 + 0.006, RZ, { r: 0.007, b: 0.003, part: 'cb' });
    K.pbox(rk, RW - 0.02, 0.04, RD - 0.02, M.steelDark, RX, 0.02, RZ, { r: 0.006, b: 0.002, part: 'cb' });
    const RF = RZ + RD / 2;
    // vertical perforated panel
    const vp = new THREE.Mesh(new THREE.PlaneGeometry(RW - 0.045, 0.60), K.perfMat('ventDense', 1, 1));
    vp.position.set(RX + 0.016, 0.44, RF + 0.0018); vp.userData.part = 'cb'; vp.castShadow = false; rk.add(vp);
    // left edge status LED / breaker column (slim bezels)
    [M.ledGreen, M.ledOff, M.ledAmber, M.ledOff, M.ledGreen, M.ledOff, M.ledOff].forEach(function (mn, i) {
      const ly = 0.735 - i * 0.088;
      K.pbox(rk, 0.016, 0.024, 0.008, M.dark, RX - 0.046, ly, RF + 0.004, { r: 0.002, b: 0.001, part: 'cb' });
      K.cyl(rk, 0.0032, 0.0032, 0.004, mn, RX - 0.046, ly, RF + 0.0085, { rx: Math.PI / 2, seg: 10, part: 'cb', cast: false });
    });
    // XPV559 plate + Lam mark (compact) + rack front panel seams
    K.decal(rk, K.dynText('XPV559', { w: 512, h: 128, bg: '#2b3035', color: '#eef1f4', size: 66, weight: '800', border: '#aeb4b9', borderW: 6 }), 0.082, 0.024, RX, 0.862, RF + 0.002, { part: 'cb' });
    K.decal(rk, K.tex('lamKiyo'), 0.072, 0.016, RX, 0.828, RF + 0.002, { part: 'cb' });
    K.decal(rk, K.tex('warnSmallC'), 0.064, 0.021, RX, 0.072, RF + 0.002, { part: 'cb' });
    K.decal(rk, K.dynText('CONTROL RACK', { w: 512, h: 64, bg: '#22262a', color: '#eef1f4', size: 36, weight: '800', border: '#8b939b', borderW: 4 }), 0.082, 0.011, RX, 0.788, RF + 0.002, { part: 'cb' });
    seamZ(rk, 0.0022, 0.56, RX + 0.056, 0.44, RF + 0.001, 'cb');
    seamZ(rk, 0.0022, 0.56, RX - 0.056, 0.44, RF + 0.001, 'cb');
    // top perf vent on the rack cap
    const rtv = new THREE.Mesh(new THREE.PlaneGeometry(RW - 0.03, RD - 0.04), K.perfMat('genPerfHoles', 0.45, 0.56));
    rtv.rotation.x = -Math.PI / 2; rtv.position.set(RX, RY1 + 0.018, RZ); rtv.userData.part = 'cb'; rtv.castShadow = false; rk.add(rtv);
    if (!lod) {
      [[RX - 0.05, 0.06], [RX + 0.05, 0.06], [RX - 0.05, 0.88], [RX + 0.05, 0.88]].forEach(function (b) {
        hexBolt(rk, b[0], b[1], RF + 0.001, 0.0029, 'z', 'cb');
      });
      [0.16, 0.44, 0.70].forEach(function (by) { hexBolt(rk, RX - 0.064, by, RF + 0.001, 0.0027, 'z', 'cb'); });
    }
    out.genCallout = { p: [cx + 0.05, 0.38, 1.275], t: 'GEN Cover (Kiyo C 경사 카트 + 제어 랙)', s: '경사 전면 RF 카트(캐스터 4) + XPV559 수직 제어 랙' };
    out.genFocusHint = 'sloped';
  }

  /* =========================================================
     4) Kiyo F / FX — integrated white perforated lower chassis (853-038269-624)
     ========================================================= */
  function buildIntegrated(genRoot, ctx) {
    const lod = ctx.lod, CW = ctx.paint, out = ctx.out;
    const X0 = -0.78, X1 = 0.42, Z0 = 0.54, Z1 = 1.26;
    const W = X1 - X0, D = Z1 - Z0, CX = (X0 + X1) / 2, CZ = (Z0 + Z1) / 2;
    const DECK_TOP = cartBase(genRoot, X0, X1, Z0, Z1, { lod: lod, paint: CW, deckY: 0.100, deckT: 0.018, inset: 0.105, insetZ: 0.115, extraMid: true });
    const Y0 = DECK_TOP, Y1 = 0.540, SH = Y1 - Y0, SHC = (Y0 + Y1) / 2, TH = 0.018;

    /* ---- always-visible chassis frame (open when the cover panels are off) ---- */
    const fr = new THREE.Group(); fr.name = 'FxChassisFrame'; genRoot.add(fr);
    K.pbox(fr, TH, SH, D, CW, X0 + TH / 2, SHC, CZ, { r: 0.008, b: 0.003, part: 'genCover', name: 'FxSideL' });
    K.pbox(fr, TH, SH, D, CW, X1 - TH / 2, SHC, CZ, { r: 0.008, b: 0.003, part: 'genCover', name: 'FxSideR' });
    K.pbox(fr, W - 2 * TH, SH, 0.020, CW, CX, SHC, Z0 + 0.010, { r: 0.008, b: 0.003, part: 'genCover', name: 'FxBackWall' });
    K.b(fr, W - 2 * TH - 0.02, SH - 0.03, 0.004, M.innerDark, CX, SHC, Z0 + 0.022, { cast: false, part: 'genCover' });
    // top rim rails
    K.pbox(fr, W, 0.022, 0.030, CW, CX, Y1 + 0.011, Z1 - 0.015, { r: 0.006, b: 0.003, part: 'genCover' });
    K.pbox(fr, W, 0.022, 0.030, CW, CX, Y1 + 0.011, Z0 + 0.015, { r: 0.006, b: 0.003, part: 'genCover' });
    K.pbox(fr, 0.030, 0.022, D, CW, X0 + 0.015, Y1 + 0.011, CZ, { r: 0.006, b: 0.003, part: 'genCover' });
    K.pbox(fr, 0.030, 0.022, D, CW, X1 - 0.015, Y1 + 0.011, CZ, { r: 0.006, b: 0.003, part: 'genCover' });
    // front corner posts (visible with cover OFF)
    [[X0 + 0.020, Z1 - 0.020], [X1 - 0.020, Z1 - 0.020]].forEach(function (p) {
      K.pbox(fr, 0.030, SH, 0.030, CW, p[0], SHC, p[1], { r: 0.006, b: 0.003, part: 'genCover' });
    });
    // side perforated fields (outer side faces)
    const sl = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.28), K.perfMat('genPerfHoles', 1.75, 1.12));
    sl.rotation.y = -Math.PI / 2; sl.position.set(X0 - 0.0008, 0.32, CZ); sl.userData.part = 'genCover'; sl.castShadow = false; fr.add(sl);
    const sr = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.28), K.perfMat('genPerfHoles', 1.75, 1.12));
    sr.rotation.y = Math.PI / 2; sr.position.set(X1 + 0.0008, 0.32, CZ); sr.userData.part = 'genCover'; sr.castShadow = false; fr.add(sr);

    /* ---- interior : LVBP Apex 1513 / HVBP Paramount 3013 (left bay) ---- */
    const lvbp = new THREE.Group(); lvbp.name = 'GEN_LVBP'; genRoot.add(lvbp); out.genLvbp = lvbp;
    const hvbp = new THREE.Group(); hvbp.name = 'GEN_HVBP'; genRoot.add(hvbp); out.genHvbp = hvbp;
    const MX = -0.45;
    // Apex
    const modA = apexModule(lod, 'lvbp'); modA.position.set(MX, Y0, 0.86); lvbp.add(modA);
    const PA = apexPorts(MX, Y0, 0.86);
    if (!lod) {
      // tidy leads along the deck front strip → gap between the two bays → Bias Match chassis
      K.tube(lvbp, [PA.rf, [PA.rf[0], 0.126, 1.198], [-0.33, 0.121, 1.190], [-0.20, 0.121, 1.172], [-0.158, 0.130, 1.130], [-0.150, 0.170, 1.075], [-0.150, 0.230, 1.030], [-0.152, 0.270, 0.990]], 0.0155, M.cableBlack, { segLen: 0.05, radial: 12, part: 'lvbp' });
      const fw1 = [PA.w1, [PA.w1[0], 0.128, 1.198], [-0.50, 0.125, 1.204], [-0.33, 0.128, 1.198], [-0.20, 0.128, 1.180], [-0.168, 0.137, 1.135], [-0.160, 0.174, 1.080], [-0.160, 0.232, 1.035], [-0.162, 0.268, 0.995]];
      K.tube(lvbp, fw1, 0.0105, M.clearTube, { segLen: 0.05, radial: 10, part: 'lvbp' });
      ringsAt(lvbp, fw1, 0.0112, 0.003, M.teal, [0.35, 0.82], { part: 'lvbp', seg: 14 });
      const fw2 = [PA.w2, [PA.w2[0], 0.126, 1.202], [-0.21, 0.120, 1.192], [-0.185, 0.118, 1.170], [-0.146, 0.126, 1.128], [-0.140, 0.166, 1.075], [-0.140, 0.226, 1.030], [-0.142, 0.266, 0.992]];
      K.tube(lvbp, fw2, 0.0105, M.clearTube, { segLen: 0.05, radial: 10, part: 'lvbp' });
      ringsAt(lvbp, fw2, 0.0112, 0.003, M.redCable, [0.35, 0.82], { part: 'lvbp', seg: 14 });
      K.tube(lvbp, [PA.pw, [PA.pw[0], 0.140, 1.202], [-0.48, 0.138, 1.210], [-0.33, 0.138, 1.206], [-0.20, 0.138, 1.188], [-0.176, 0.145, 1.140], [-0.170, 0.180, 1.085], [-0.170, 0.236, 1.040], [-0.172, 0.266, 1.002]], 0.0135, M.greySleeve, { segLen: 0.05, radial: 10, part: 'lvbp' });
      K.tube(lvbp, [PA.cc, [PA.cc[0], 0.122, 1.196], [-0.19, 0.118, 1.168], [-0.132, 0.126, 1.125], [-0.128, 0.168, 1.072], [-0.128, 0.228, 1.028], [-0.130, 0.264, 0.990]], 0.0075, M.cableBlack, { segLen: 0.055, radial: 8, part: 'lvbp' });
    }
    // Paramount 3013
    const modB = paramountModule(lod, 'hvbp'); modB.position.set(MX, Y0, 0.87); hvbp.add(modB);
    const PB = paramountPorts(MX, Y0, 0.87);
    if (!lod) {
      // leads from the top connector deck → over the module top → gap between bays → Bias Match
      K.tube(hvbp, [PB.rf, [PB.rf[0], 0.465, 0.790], [-0.34, 0.472, 0.830], [-0.220, 0.468, 0.880], [-0.160, 0.440, 0.945], [-0.150, 0.390, 1.000], [-0.150, 0.300, 1.005], [-0.152, 0.260, 0.990]], 0.0155, M.cableBlack, { segLen: 0.05, radial: 12, part: 'hvbp' });
      const hw1 = [PB.w1, [PB.w1[0], 0.448, 0.790], [-0.300, 0.458, 0.850], [-0.230, 0.456, 0.905], [-0.170, 0.436, 0.960], [-0.160, 0.385, 1.005], [-0.160, 0.300, 1.010], [-0.162, 0.255, 0.995]];
      K.tube(hvbp, hw1, 0.0105, M.clearTube, { segLen: 0.05, radial: 10, part: 'hvbp' });
      ringsAt(hvbp, hw1, 0.0112, 0.003, M.teal, [0.3, 0.8], { part: 'hvbp', seg: 14 });
      const hw2 = [PB.w2, [PB.w2[0], 0.448, 0.800], [-0.230, 0.455, 0.870], [-0.176, 0.452, 0.930], [-0.140, 0.432, 0.975], [-0.140, 0.382, 1.010], [-0.140, 0.300, 1.012], [-0.142, 0.255, 0.992]];
      K.tube(hvbp, hw2, 0.0105, M.clearTube, { segLen: 0.05, radial: 10, part: 'hvbp' });
      ringsAt(hvbp, hw2, 0.0112, 0.003, M.redCable, [0.3, 0.8], { part: 'hvbp', seg: 14 });
      K.tube(hvbp, [PB.ac, [PB.ac[0], 0.478, 0.790], [-0.48, 0.484, 0.835], [-0.340, 0.478, 0.880], [-0.230, 0.470, 0.920], [-0.176, 0.440, 0.970], [-0.170, 0.385, 1.008], [-0.170, 0.300, 1.012], [-0.172, 0.265, 1.000]], 0.0135, M.greySleeve, { segLen: 0.05, radial: 10, part: 'hvbp' });
      K.tube(hvbp, [PB.cc, [PB.cc[0], 0.430, 0.905], [-0.50, 0.468, 0.880], [-0.36, 0.470, 0.855], [-0.23, 0.462, 0.860], [-0.160, 0.436, 0.920], [-0.130, 0.386, 0.985], [-0.128, 0.300, 1.002], [-0.130, 0.262, 0.988]], 0.0075, M.cableBlack, { segLen: 0.055, radial: 8, part: 'hvbp' });
    }

    /* ---- integrated Cathode / Bias Match chassis (right bay) ---- */
    const bm = new THREE.Group(); bm.name = 'FxBiasMatch'; genRoot.add(bm);
    const BX = 0.125, BW = 0.46, BH = 0.215, BD = 0.50, BY0 = Y0, BZ = 0.86, BF = BZ + BD / 2;
    K.pbox(bm, BW, BH, BD, M.alu, BX, BY0 + BH / 2, BZ, { r: 0.012, b: 0.005, part: 'biasMatch' });
    K.b(bm, BW - 0.06, BH - 0.075, 0.004, M.innerDark, BX, BY0 + BH / 2 - 0.008, BF + 0.0015, { cast: false, part: 'biasMatch' });
    [[0, BH / 2 - 0.004, BW + 0.02, 0.014], [0, -BH / 2 + 0.004, BW + 0.02, 0.014]].forEach(function (f) {
      K.pbox(bm, f[2], f[3], 0.010, M.steelDark, BX + f[0], BY0 + BH / 2 + f[1], BF + 0.004, { r: 0.004, b: 0.002, part: 'biasMatch' });
    });
    [-1, 1].forEach(function (s) { K.pbox(bm, 0.014, BH + 0.02, 0.010, M.steelDark, BX + s * (BW / 2 - 0.004), BY0 + BH / 2, BF + 0.004, { r: 0.004, b: 0.002, part: 'biasMatch' }); });
    [-0.115, 0.115].forEach(function (dx) {
      K.cyl(bm, 0.044, 0.044, 0.115, M.nickel, BX + dx, BY0 + BH * 0.47, BF + 0.012, { rx: Math.PI / 2, seg: lod ? 14 : 22, part: 'biasMatch' });
      K.cyl(bm, 0.046, 0.046, 0.030, M.ceramic, BX + dx, BY0 + BH * 0.47, BF + 0.032, { rx: Math.PI / 2, seg: lod ? 14 : 22, part: 'biasMatch' });
      K.cyl(bm, 0.012, 0.012, 0.050, M.redCable, BX + dx, BY0 + BH * 0.47, BF + 0.072, { rx: Math.PI / 2, seg: 12, part: 'biasMatch' });
    });
    if (!lod) {
      K.torus(bm, 0.050, 0.016, M.brass, BX, BY0 + BH * 0.47, BF + 0.030, { seg: 26, tub: 8, part: 'biasMatch' });
      K.pbox(bm, BW - 0.12, 0.018, 0.010, M.pcbGreen, BX, BY0 + BH - 0.030, BF + 0.012, { r: 0.003, b: 0.002, part: 'biasMatch' });
    }
    K.decal(bm, K.dynText('CATHODE / BIAS MATCH', { w: 1024, h: 96, bg: '#2b3035', color: '#e9edf0', size: 44, weight: '800', border: '#aeb4b9', borderW: 5 }), BW - 0.10, 0.030, BX, BY0 + BH - 0.018, BF + 0.001, { part: 'biasMatch' });
    /* ---- v35 interior : aluminium rack rails, rear wall fan guards, harness ties ---- */
    [Y0 + 0.012, Y0 + 0.225].forEach(function (ry) {
      K.pbox(genRoot, W - 0.06, 0.014, 0.020, M.alu, CX, ry, Z0 + 0.030, { r: 0.004, b: 0.0015, part: 'genCover', cast: false });
    });
    if (!lod) {
      fanGuard(genRoot, -0.45, 0.36, Z0 + 0.022, 0.090, true, 'genCover', {});
      fanGuard(genRoot, 0.12, 0.36, Z0 + 0.022, 0.090, true, 'genCover', {});
      [X0 + 0.06, CX, X1 - 0.06].forEach(function (rx) { hexBolt(genRoot, rx, 0.50, Z0 + 0.022, 0.0030, 'z', 'genCover'); });
    }

    /* ---- cover : outer perforated front panel + top lid ---- */
    const cover = new THREE.Group(); cover.name = 'GENCover'; genRoot.add(cover); out.cover = cover;
    const FZ = Z1 - TH / 2;
    K.pbox(cover, W, SH, TH, CW, CX, SHC, FZ, { r: 0.008, b: 0.003, part: 'genCover', name: 'FxFrontPanel' });
    const LID_Y = Y1 + 0.022;
    K.pbox(cover, W, TH, D, CW, CX, LID_Y + TH / 2, CZ, { r: 0.010, b: 0.004, part: 'genCover', name: 'FxTopLid' });
    function perfField(cx0, cy0, w, h) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), K.perfMat('genPerfHoles', +(w / 0.25).toFixed(2), +(h / 0.25).toFixed(2)));
      m.position.set(cx0, cy0, Z1 + 0.0012); m.userData.part = 'genCover'; m.castShadow = false; cover.add(m);
      return m;
    }
    perfField(CX, 0.488, 0.70, 0.050);
    perfField(CX, 0.158, 0.70, 0.050);
    perfField(0.335, 0.318, 0.105, 0.250);
    perfField(CX + 0.245, 0.318, 0.085, 0.250);
    // round cable cutout (dark well + ring + inner connector)
    K.cyl(cover, 0.082, 0.082, 0.006, M.deep, -0.06, 0.312, Z1 + 0.0015, { rx: Math.PI / 2, seg: 30, part: 'genCover', cast: false });
    K.torus(cover, 0.085, 0.006, M.steelDark, -0.06, 0.312, Z1 + 0.0035, { seg: 32, tub: 8, part: 'genCover', cast: false });
    if (!lod) {
      K.cyl(cover, 0.020, 0.020, 0.018, M.brass, -0.06, 0.312, Z1 + 0.002, { rx: Math.PI / 2, seg: 16, part: 'genCover' });
      K.b(cover, 0.07, 0.016, 0.004, M.pcbGreen, -0.06, 0.274, Z1 + 0.001, { cast: false, part: 'genCover' });
    }
    // left service / switch window (open recess with connector + wiring + PCB)
    (function () {
      const wx = -0.60, wy = 0.315, ww = 0.165, wh = 0.230;
      K.b(cover, ww, wh, 0.004, M.innerDark, wx, wy, Z1 + 0.0015, { cast: false, part: 'genCover' });
      K.pbox(cover, ww + 0.016, 0.007, 0.007, CW, wx, wy + wh / 2 + 0.0035, Z1 + 0.0035, { r: 0.002, b: 0.001, part: 'genCover' });
      K.pbox(cover, ww + 0.016, 0.007, 0.007, CW, wx, wy - wh / 2 - 0.0035, Z1 + 0.0035, { r: 0.002, b: 0.001, part: 'genCover' });
      [-1, 1].forEach(function (s) { K.pbox(cover, 0.007, wh + 0.014, 0.007, CW, wx + s * (ww / 2 + 0.0035), wy, Z1 + 0.0035, { r: 0.002, b: 0.001, part: 'genCover' }); });
      if (!lod) {
        K.mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.070, 16), M.yellow, wx - 0.045, wy - 0.035, Z1 + 0.005, { parent: cover, seg: 16, rz: Math.PI / 2, part: 'genCover' });
        K.b(cover, 0.090, 0.045, 0.004, M.pcbGreen, wx + 0.020, wy + 0.055, Z1 + 0.005, { cast: false, part: 'genCover' });
        K.tube(cover, [[wx - 0.050, wy + 0.060, Z1 + 0.006], [wx + 0.010, wy + 0.075, Z1 + 0.006], [wx + 0.050, wy + 0.030, Z1 + 0.006], [wx + 0.040, wy - 0.040, Z1 + 0.006]], 0.007, M.redCable, { segLen: 0.04, radial: 8, part: 'genCover' });
        K.tube(cover, [[wx - 0.030, wy - 0.020, Z1 + 0.006], [wx + 0.020, wy - 0.030, Z1 + 0.006], [wx + 0.045, wy - 0.070, Z1 + 0.006]], 0.006, M.rubber, { segLen: 0.04, radial: 8, part: 'genCover' });
      }
    })();
    // v36 : clean white-framed honeycomb intake cut-out between the service window and the round cutout
    intakeGrille(cover, -0.330, 0.322, Z1, 0.240, 0.215, { frameMat: CW, slats: lod ? 0 : 8, bolts: false, fw: 0.006, part: 'genCover' });
    // panel seams (thin shadow gaps) + compact labels
    seamZ(cover, 0.0022, SH - 0.070, X0 + 0.040, SHC, Z1 + 0.001, 'genCover');
    seamZ(cover, 0.0022, SH - 0.070, X1 - 0.040, SHC, Z1 + 0.001, 'genCover');
    seamZ(cover, W - 0.100, 0.0022, CX, 0.455, Z1 + 0.001, 'genCover');
    K.decal(cover, K.tex('lamKiyo'), 0.105, 0.024, 0.335, 0.105, Z1 + 0.001, { part: 'genCover' });
    K.decal(cover, K.tex('dangerLabelB'), 0.072, 0.032, -0.680, 0.115, Z1 + 0.001, { part: 'genCover' });
    K.decal(cover, K.tex('warnSmallC'), 0.070, 0.024, 0.335, 0.466, Z1 + 0.001, { part: 'genCover' });
    K.decal(cover, K.tex('labelStrip'), 0.070, 0.020, -0.66, 0.475, Z1 + 0.001, { part: 'genCover' });
    K.decal(cover, K.dynText('KIYO F \u00B7 853-038269-624', { w: 640, h: 66, bg: '#22262a', color: '#eef1f4', size: 38, weight: '800', border: '#8b939b', borderW: 4 }), 0.165, 0.018, -0.330, 0.180, Z1 + 0.001, { part: 'genCover' });
    if (!lod) {
      // hex bolt ring around the front panel perimeter + side walls
      for (let i = 0; i < 9; i++) {
        const bx = X0 + 0.07 + i * ((W - 0.14) / 8);
        hexBolt(cover, bx, 0.135, Z1 + 0.002, 0.0031, 'z', 'genCover');
        hexBolt(cover, bx, 0.525, Z1 + 0.002, 0.0031, 'z', 'genCover');
      }
      [0.20, 0.40].forEach(function (by) {
        hexBolt(cover, X0 + 0.015, by, Z1 + 0.002, 0.0031, 'z', 'genCover');
        hexBolt(cover, X1 - 0.015, by, Z1 + 0.002, 0.0031, 'z', 'genCover');
      });
      [0.16, 0.34, 0.50].forEach(function (by) {
        [Z0 + 0.07, CZ, Z1 - 0.07].forEach(function (bz) {
          hexBolt(cover, X0 - 0.001, by, bz, 0.0030, '-x', 'genCover');
          hexBolt(cover, X1 + 0.001, by, bz, 0.0030, 'x', 'genCover');
        });
      });
      // service window slim latch + hinges
      K.pbox(cover, 0.016, 0.026, 0.006, M.steelDark, -0.512, 0.315, Z1 + 0.006, { r: 0.002, b: 0.001, part: 'genCover' });
      [0.235, 0.395].forEach(function (hy) {
        K.pbox(cover, 0.014, 0.030, 0.006, M.steelDark, -0.684, hy, Z1 + 0.004, { r: 0.002, b: 0.001, part: 'genCover' });
      });
    }
    // top lid perforated field + slim lifting handles
    const tp = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.40), K.perfMat('genPerfHoles', 2.88, 1.6));
    tp.rotation.x = -Math.PI / 2; tp.position.set(CX, LID_Y + TH + 0.0012, CZ); tp.userData.part = 'genCover'; tp.castShadow = false; cover.add(tp);
    K.handle(cover, [X0 + 0.11, LID_Y + TH, CZ], [X0 + 0.21, LID_Y + TH, CZ], [0, 1, 0], 0.028, 0.007, M.steel);
    K.handle(cover, [X1 - 0.21, LID_Y + TH, CZ], [X1 - 0.11, LID_Y + TH, CZ], [0, 1, 0], 0.028, 0.007, M.steel);
    if (!lod) {
      [[X0 + 0.06, 0.13], [X1 - 0.06, 0.13], [X0 + 0.06, 0.52], [X1 - 0.06, 0.52], [CX - 0.3, 0.52], [CX + 0.3, 0.52]].forEach(function (b) {
        K.bolt(cover, b[0], b[1], Z1 + 0.001, 0.0030, { part: 'genCover' });
      });
    }
    out.genCallout = { p: [CX, 0.34, 1.275], t: 'GEN Cover (Kiyo F 통합 하부 섀시)', s: '853-038269-624 통합 하부 섀시(캐스터 6) · Paramount 3013 / Apex 1513 + Bias Match' };
    out.genFocusHint = 'integrated';
  }

  /* =========================================================
     5) Kiyo G · GX — floor-hugging full-width dark rack chassis,
        3 round cooling fans, CB11~CB15 L breaker panel, dual Bias Gen
     ========================================================= */
  /* v36 : slim realistic axial cooling fan — deep dark well, 7 swept blades, hub,
     thin wire guard (bezel ring + 3 wire rings + 4 spokes) */
  function coolingFan(parent, x, y, z, R, lod, part) {
    // recessed well : dark back disc + deep open barrel wall
    K.cyl(parent, R * 0.96, R * 0.96, 0.006, M.deep, x, y, z - 0.012, { rx: Math.PI / 2, seg: lod ? 18 : 30, part: part, cast: false });
    K.cyl(parent, R * 1.02, R * 1.02, 0.022, M.deep, x, y, z - 0.010, { rx: Math.PI / 2, open: true, seg: lod ? 18 : 30, part: part, cast: false });
    // fan blades (swept radial blades) + hub
    const fb = lod ? 5 : 7;
    for (let i = 0; i < fb; i++) {
      const a = (i / fb) * Math.PI * 2;
      const geo = new THREE.BoxGeometry(R * 0.66, R * 0.26, 0.0022);
      geo.translate(R * 0.50, 0, 0); geo.rotateX(0.55);
      const bl = K.mesh(geo, M.fanBlade, x, y, z - 0.004, { parent: parent, part: part, cast: false });
      bl.rotation.z = a + 0.25;
    }
    K.cyl(parent, R * 0.21, R * 0.21, 0.024, M.dark, x, y, z - 0.002, { rx: Math.PI / 2, seg: 18, part: part, cast: false });
    K.cyl(parent, R * 0.085, R * 0.085, 0.006, M.steelDark, x, y, z + 0.011, { rx: Math.PI / 2, seg: 14, part: part, cast: false });
    // slim protective wire guard
    K.torus(parent, R, 0.0052, M.steelDark, x, y, z + 0.010, { seg: lod ? 20 : 32, tub: 6, part: part, cast: false });
    (lod ? [0.55] : [0.74, 0.48, 0.22]).forEach(function (k) {
      K.torus(parent, R * k, 0.0016, M.steel, x, y, z + 0.011, { seg: lod ? 18 : 28, tub: 4, part: part, cast: false });
    });
    K.b(parent, R * 2, 0.0022, 0.0016, M.steel, x, y, z + 0.0115, { part: part, cast: false });
    K.b(parent, 0.0022, R * 2, 0.0016, M.steel, x, y, z + 0.0115, { part: part, cast: false });
    if (!lod) {
      for (let q = 0; q < 4; q++) {
        const g = new THREE.BoxGeometry(R * 2, 0.0018, 0.0014);
        const m = K.mesh(g, M.steel, x, y, z + 0.0112, { parent: parent, part: part, cast: false });
        m.rotation.z = Math.PI / 4 + q * Math.PI / 2;
      }
      // 4 corner mounting screws
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) {
        hexBolt(parent, x + s[0] * R * 1.13, y + s[1] * R * 1.13, z + 0.001, 0.0024, 'z', part);
      });
    }
  }

  function buildDualRack(genRoot, ctx) {
    const lod = ctx.lod, CW = ctx.paint, out = ctx.out;
    const DM = M.darkMetal;
    const X0 = -0.84, X1 = 0.42, Z0 = 0.54, Z1 = 1.22;
    const W = X1 - X0, D = Z1 - Z0, CX = (X0 + X1) / 2, CZ = (Z0 + Z1) / 2;
    const BASE_H = 0.055, Y0 = 0.062, Y1 = 0.620, SH = Y1 - Y0, SHC = (Y0 + Y1) / 2;

    /* ---- floor-hugging plinth + levelling feet (no casters) ---- */
    K.pbox(genRoot, W + 0.024, BASE_H, D + 0.024, M.aluDark, CX, BASE_H / 2 + 0.006, CZ, { r: 0.010, b: 0.004, part: 'genCover', name: 'GxPlinth' });
    [[X0 + 0.06, Z0 + 0.06], [X1 - 0.06, Z0 + 0.06], [X0 + 0.06, Z1 - 0.06], [X1 - 0.06, Z1 - 0.06]].forEach(function (p) {
      K.cyl(genRoot, 0.036, 0.042, 0.016, M.steelDark, p[0], 0.008, p[1], { seg: 16, part: 'genCover' });
    });

    /* ---- full-width rack chassis shell (always visible) ---- */
    const frame = new THREE.Group(); frame.name = 'GxRackFrame'; genRoot.add(frame);
    K.pbox(frame, W - 0.04, 0.020, D - 0.04, DM, CX, Y0 + 0.010, CZ, { r: 0.006, b: 0.002, part: 'genCover' });
    K.pbox(frame, 0.026, SH, D, DM, X0 + 0.013, SHC, CZ, { r: 0.008, b: 0.003, part: 'genCover', name: 'GxSideL' });
    K.pbox(frame, 0.026, SH, D, DM, X1 - 0.013, SHC, CZ, { r: 0.008, b: 0.003, part: 'genCover', name: 'GxSideR' });
    K.pbox(frame, W - 0.052, SH, 0.026, DM, CX, SHC, Z0 + 0.013, { r: 0.008, b: 0.003, part: 'genCover', name: 'GxBack' });
    // interior rack shelf + rails
    K.pbox(frame, W - 0.06, 0.018, D - 0.07, M.steelDark, CX, 0.132, CZ, { r: 0.005, b: 0.002, part: 'genCover' });
    [0.205, 0.372].forEach(function (ry) {
      K.pbox(frame, W - 0.07, 0.028, 0.014, M.steel, CX, ry, Z0 + 0.034, { r: 0.004, b: 0.002, part: 'genCover', cast: false });
    });
    // side vent grilles (outer)
    [-1, 1].forEach(function (sd) {
      const sv = new THREE.Mesh(new THREE.PlaneGeometry(D * 0.60, SH * 0.55), K.perfMat('genVent', 2, 2));
      sv.position.set(sd < 0 ? X0 - 0.0008 : X1 + 0.0008, SHC, CZ); sv.rotation.y = sd > 0 ? Math.PI / 2 : -Math.PI / 2;
      sv.userData.part = 'genCover'; sv.castShadow = false; frame.add(sv);
    });
    // top frame plate
    K.pbox(frame, W, 0.022, D, DM, CX, Y1 + 0.011, CZ, { r: 0.008, b: 0.003, part: 'genCover', name: 'GxTopFrame' });
    // right top vent grille
    const rtv = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.44), K.perfMat('genVent', 2, 1));
    rtv.rotation.x = -Math.PI / 2; rtv.position.set(0.21, Y1 + 0.0228, 0.96); rtv.userData.part = 'genCover'; rtv.castShadow = false; frame.add(rtv);

    /* ---- L-shaped CB11~CB15 interlock breaker panel (top + left wing) ---- */
    const bp = new THREE.Group(); bp.name = 'GxBreakerPanel'; genRoot.add(bp);
    const TOPY = Y1 + 0.022;
    const PAX0 = X0 + 0.02, PAX1 = 0.02, PAZ0 = 0.72, PAZ1 = Z1 - 0.02;
    const PAW = PAX1 - PAX0, PAD = PAZ1 - PAZ0, PACX = (PAX0 + PAX1) / 2, PACZ = (PAZ0 + PAZ1) / 2;
    K.pbox(bp, PAW, 0.012, PAD, CW, PACX, TOPY + 0.006, PACZ, { r: 0.008, b: 0.003, part: 'genCover', name: 'GxBreakerTop' });
    K.decal(bp, K.tex('gxBreakerPanel'), PAW - 0.014, PAD - 0.014, PACX, TOPY + 0.0128, PACZ, { rx: -Math.PI / 2, part: 'genCover' });
    // L extension to the back-left
    const PBX0 = PAX0, PBX1 = -0.36, PBZ0 = Z0 + 0.02, PBZ1 = PAZ0;
    K.pbox(bp, PBX1 - PBX0, 0.012, PBZ1 - PBZ0, CW, (PBX0 + PBX1) / 2, TOPY + 0.006, (PBZ0 + PBZ1) / 2, { r: 0.008, b: 0.003, part: 'genCover' });
    const pbp = new THREE.Mesh(new THREE.PlaneGeometry((PBX1 - PBX0) - 0.024, (PBZ1 - PBZ0) - 0.024), K.perfMat('genPerfHoles', 1.6, 0.52));
    pbp.rotation.x = -Math.PI / 2; pbp.position.set((PBX0 + PBX1) / 2, TOPY + 0.0128, (PBZ0 + PBZ1) / 2); pbp.userData.part = 'genCover'; pbp.castShadow = false; bp.add(pbp);
    // left vertical wing (CB1~CB5)
    const wingX = X0 - 0.014;
    K.pbox(bp, 0.012, 0.40, D - 0.04, CW, wingX, Y1 - 0.16, CZ, { r: 0.006, b: 0.002, part: 'genCover', name: 'GxBreakerSide' });
    K.decal(bp, K.tex('gxBreakerSide'), 0.56, 0.37, wingX - 0.0068, Y1 - 0.16, CZ, { ry: -Math.PI / 2, part: 'genCover' });
    // 3D breaker bodies + blue toggles on the top panel (5 columns CB11~CB15)
    const hTxt = PAD - 0.014;
    const bz = PACZ - hTxt / 2 + 0.39 * hTxt;
    for (let i = 0; i < 5; i++) {
      const bx = PAX0 + 0.012 + (PAW - 0.024) * (0.115 + 0.158 * (i + 0.5));
      K.pbox(bp, 0.060, 0.017, 0.068, M.steelDark, bx, TOPY + 0.012 + 0.0085, bz, { r: 0.003, b: 0.0015, part: 'genCover' });
      if (!lod) K.pbox(bp, 0.026, 0.014, 0.034, M.navy, bx, TOPY + 0.012 + 0.024, bz, { r: 0.003, b: 0.0012, part: 'genCover', rx: i % 2 ? -0.12 : 0.12 });
    }
    /* ---- v35 : breaker panel hardware — hex bolt ring, 3D AC PWR rocker, seam strips ---- */
    if (!lod) {
      for (let i = 0; i < 6; i++) {
        const bx = PAX0 + 0.03 + i * ((PAW - 0.06) / 5);
        hexBolt(bp, bx, TOPY + 0.012, PAZ0 + 0.022, 0.0032, 'y', 'genCover');
        hexBolt(bp, bx, TOPY + 0.012, PAZ1 - 0.022, 0.0032, 'y', 'genCover');
      }
      [0.30, 0.55].forEach(function (t) {
        hexBolt(bp, PAX0 + 0.022, TOPY + 0.012, PAZ0 + t * PAD, 0.0032, 'y', 'genCover');
        hexBolt(bp, PAX1 - 0.022, TOPY + 0.012, PAZ0 + t * PAD, 0.0032, 'y', 'genCover');
      });
      // 3D AC PWR green rocker + white push button (top panel, left-bottom of texture)
      K.pbox(bp, 0.046, 0.010, 0.034, M.steelDark, PAX0 + 0.058, TOPY + 0.017, PAZ0 + 0.650 * PAD, { r: 0.003, b: 0.0012, part: 'genCover' });
      K.pbox(bp, 0.030, 0.010, 0.018, M.ledGreen, PAX0 + 0.058, TOPY + 0.022, PAZ0 + 0.650 * PAD, { r: 0.003, b: 0.0012, part: 'genCover', rx: 0.10 });
      K.pbox(bp, 0.036, 0.010, 0.030, M.whiteCable, PAX0 + 0.058, TOPY + 0.017, PAZ0 + 0.612 * PAD, { r: 0.003, b: 0.0012, part: 'genCover' });
      // edge trim strips along the top breaker panel
      K.b(bp, PAW - 0.02, 0.003, 0.004, M.seam, PACX, TOPY + 0.0128, PAZ0 + 0.012, { cast: false, part: 'genCover' });
      K.b(bp, PAW - 0.02, 0.003, 0.004, M.seam, PACX, TOPY + 0.0128, PAZ1 - 0.012, { cast: false, part: 'genCover' });
      // side wing hex bolts
      [0.10, 0.26, 0.42, 0.56].forEach(function (t) {
        hexBolt(bp, wingX - 0.007, Y1 - 0.16 + 0.17, CZ + (t - 0.33) * (D - 0.12), 0.0029, '-x', 'genCover');
      });
    }

    /* ---- rack-mount RF generators (Bias Gen 1 / Bias Gen 2) ---- */
    const lvbp = new THREE.Group(); lvbp.name = 'GEN_LVBP'; genRoot.add(lvbp); out.genLvbp = lvbp;   // Bias Gen 1 single
    const hvbp = new THREE.Group(); hvbp.name = 'GEN_HVBP'; genRoot.add(hvbp); out.genHvbp = hvbp;   // Bias Gen 1 + Bias Gen 2 dual
    const MY = 0.146, MZ = 0.870;
    function rackEars(mod, part, label) {
      [-1, 1].forEach(function (s) {
        K.pbox(mod, 0.022, 0.220, 0.010, M.steelDark, s * 0.282, 0.120, 0.295, { r: 0.003, b: 0.0015, part: part });
        if (!lod) [0.045, 0.195].forEach(function (ey) { hexBolt(mod, s * 0.282, ey, 0.301, 0.0026, 'z', part); });
      });
      // top id plate (front strip of the module top)
      K.decal(mod, K.dynText(label, { w: 512, h: 96, bg: '#1d2126', color: '#f0f3f6', size: 52, weight: '800', border: '#8b939b', borderW: 5 }), 0.150, 0.020, 0, 0.2408, 0.258, { rx: -Math.PI / 2, part: part });
    }
    const m1 = paramountModule(lod, 'lvbp'); m1.position.set(CX, MY, MZ); rackEars(m1, 'lvbp', 'BIAS GEN 1'); lvbp.add(m1);
    // dual : Bias Gen 1 (left) + Bias Gen 2 (right)
    const d1 = paramountModule(lod, 'lvbp'); d1.position.set(-0.49, MY, MZ); rackEars(d1, 'lvbp', 'BIAS GEN 1'); hvbp.add(d1);
    const d2 = paramountModule(lod, 'hvbp'); d2.position.set(0.09, MY, MZ); rackEars(d2, 'hvbp', 'BIAS GEN 2'); hvbp.add(d2);
    if (!lod) {
      // rear-wall id plates (also visible above the modules)
      ['BIAS GEN 1', 'BIAS GEN 2'].forEach(function (s, i) {
        const px = i === 0 ? -0.49 : 0.09;
        K.decal(hvbp, K.dynText(s, { w: 512, h: 96, bg: '#1d2126', color: '#f0f3f6', size: 52, weight: '800', border: '#8b939b', borderW: 5 }), 0.160, 0.026, px, 0.585, Z0 + 0.0268, { part: i === 0 ? 'lvbp' : 'hvbp' });
      });
      K.decal(lvbp, K.dynText('BIAS GEN 1', { w: 512, h: 96, bg: '#1d2126', color: '#f0f3f6', size: 52, weight: '800', border: '#8b939b', borderW: 5 }), 0.160, 0.026, CX, 0.585, Z0 + 0.0268, { part: 'lvbp' });
      // cables from each module deck to the right side wall
      const cc = function (mod, P, part) {
        // v36 : ports are absolute → convert to module-local before adding to the module group
        const mp = mod.position;
        const L = function (p) { return [p[0] - mp.x, p[1] - mp.y, p[2] - mp.z]; };
        K.tube(mod, [L(P.rf), L([P.rf[0], P.rf[1] + 0.045, P.rf[2] - 0.05]), L([P.rf[0] + 0.06, P.rf[1] + 0.060, P.rf[2] - 0.13]), L([P.rf[0] + 0.12, P.rf[1] + 0.045, Z0 + 0.075])], 0.0140, M.cableBlack, { segLen: 0.05, radial: 12, part: part });
        K.tube(mod, [L(P.ac), L([P.ac[0], P.ac[1] + 0.035, P.ac[2] - 0.02]), L([P.ac[0] - 0.045, P.ac[1] + 0.050, P.ac[2] - 0.10]), L([P.ac[0] - 0.06, P.ac[1] + 0.035, Z0 + 0.065])], 0.0105, M.greySleeve, { segLen: 0.05, radial: 10, part: part });
      };
      cc(m1, paramountPorts(CX, MY, MZ), 'lvbp');
      cc(d1, paramountPorts(-0.49, MY, MZ), 'lvbp');
      cc(d2, paramountPorts(0.09, MY, MZ), 'hvbp');
    }

    /* ---- cover : dark front panel with 3 round cooling fans ---- */
    const cover = new THREE.Group(); cover.name = 'GENCover'; genRoot.add(cover); out.cover = cover;
    const FPZ = Z1 - 0.012;
    K.pbox(cover, W - 0.05, SH - 0.02, 0.024, DM, CX, Y0 + SH / 2, FPZ, { r: 0.010, b: 0.004, part: 'genCover', name: 'GxFrontPanel' });
    [-0.40, 0.0, 0.40].forEach(function (dx) { coolingFan(cover, CX + dx, 0.345, Z1 + 0.001, 0.155, lod, 'genCover'); });
    [[0.582, 0.046], [0.108, 0.046]].forEach(function (v) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.96, v[1]), K.perfMat('genPerfHoles', 4.4, 0.22));
      m.position.set(CX, v[0], Z1 + 0.0012); m.userData.part = 'genCover'; m.castShadow = false; cover.add(m);
      K.pbox(cover, 0.976, 0.008, 0.008, M.steelDark, CX, v[0] + v[1] / 2 + 0.004, Z1 + 0.004, { r: 0.003, b: 0.0015, part: 'genCover', cast: false });
      K.pbox(cover, 0.976, 0.008, 0.008, M.steelDark, CX, v[0] - v[1] / 2 - 0.004, Z1 + 0.004, { r: 0.003, b: 0.0015, part: 'genCover', cast: false });
    });
    K.decal(cover, K.tex('warnSmallC'), 0.068, 0.023, 0.335, 0.582, Z1 + 0.0016, { part: 'genCover' });
    K.decal(cover, K.tex('lamKiyo'), 0.080, 0.019, 0.335, 0.108, Z1 + 0.0016, { part: 'genCover' });
    K.decal(cover, K.dynText('2300 KIYO GX \u00B7 GEN BAY', { w: 640, h: 64, bg: '#1d2126', color: '#eef1f4', size: 38, weight: '800', border: '#8b939b', borderW: 4 }), 0.170, 0.016, -0.56, 0.582, Z1 + 0.0016, { part: 'genCover' });
    // v36 door seams (thin shadow gaps)
    seamZ(cover, 0.0022, SH - 0.060, X0 + 0.050, SHC, Z1 + 0.001, 'genCover');
    seamZ(cover, 0.0022, SH - 0.060, X1 - 0.050, SHC, Z1 + 0.001, 'genCover');
    if (!lod) {
      // front door hex bolt ring (top / bottom / sides)
      for (let i = 0; i < 9; i++) {
        const bx = X0 + 0.06 + i * ((W - 0.12) / 8);
        hexBolt(cover, bx, 0.090, Z1 + 0.002, 0.0032, 'z', 'genCover');
        hexBolt(cover, bx, 0.603, Z1 + 0.002, 0.0032, 'z', 'genCover');
      }
      [0.20, 0.40].forEach(function (by) {
        hexBolt(cover, X0 + 0.030, by, Z1 + 0.002, 0.0032, 'z', 'genCover');
        hexBolt(cover, X1 - 0.030, by, Z1 + 0.002, 0.0032, 'z', 'genCover');
      });
      // left slim hinges + right door latch handles
      [0.20, 0.48].forEach(function (hy) {
        K.pbox(cover, 0.022, 0.050, 0.010, M.steelDark, X0 + 0.025, hy, Z1 + 0.003, { r: 0.003, b: 0.0012, part: 'genCover' });
        K.cyl(cover, 0.005, 0.005, 0.040, M.steel, X0 + 0.025, hy, Z1 + 0.007, { seg: 10, part: 'genCover', cast: false });
      });
      [0.26, 0.46].forEach(function (hy) {
        K.pbox(cover, 0.016, 0.048, 0.010, M.steelDark, X1 - 0.034, hy, Z1 + 0.004, { r: 0.003, b: 0.0012, part: 'genCover' });
        K.pbox(cover, 0.009, 0.030, 0.008, M.alu, X1 - 0.034, hy, Z1 + 0.011, { r: 0.002, b: 0.001, part: 'genCover' });
      });
      // side-wall hex bolt rows + framed side vent overlays
      [Z0 + 0.08, CZ, Z1 - 0.08].forEach(function (bz) {
        [0.11, 0.31, 0.51].forEach(function (by) {
          hexBolt(cover, X0 - 0.001, by, bz, 0.0031, '-x', 'genCover');
          hexBolt(cover, X1 + 0.001, by, bz, 0.0031, 'x', 'genCover');
        });
      });
    }
    out.genCallout = { p: [CX, 0.60, 1.235], t: 'GEN Cover (Kiyo G·GX 풀폭 랙)', s: '풀폭 랙 섀시 · 쿨링 팬 3열 · CB11~CB15 차단기 패널 · Bias Gen 1·2(3 kW)' };
    out.genFocusHint = 'dualrack';
  }

  /* =========================================================
     focus framing from the GEN bounding box (Cb mode GEN close-up)
     ========================================================= */
  function focusOf(root) {
    const box = new THREE.Box3();
    root.updateMatrixWorld(true);
    root.traverse(function (o) {
      if (o.isMesh && o.geometry) {
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
        box.union(b);
      }
    });
    if (box.isEmpty()) return { p: [-1.28, 0.94, 2.52], t: [-0.34, 0.30, 0.95] };
    const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
    const dir = new THREE.Vector3(-0.48, 0.34, 0.81).normalize();
    const dist = Math.max(1.95, s.x * 2.35, s.y * 3.1, s.z * 2.15);
    const t = new THREE.Vector3(c.x, c.y + 0.02, c.z);
    const p = t.clone().add(dir.multiplyScalar(dist));
    return { p: [p.x, p.y, p.z], t: [t.x, t.y, t.z] };
  }

  function build(kind, ctx) {
    const fn = { simple: buildSimple, sidepods: buildSidepods, sloped: buildSloped, integrated: buildIntegrated, dualrack: buildDualRack }[kind];
    if (!fn) return false;
    ensureMats();
    /* v36 : matte powder-coat clone for every GEN cart shell (no glossy plastic look) */
    if (ctx.paint && !ctx.paint._matteClone) {
      const CWP = ctx.paint.clone();
      CWP.roughness = 0.86; CWP.metalness = 0.03; CWP.bumpScale = 0.0032; CWP.envMapIntensity = 0.58;
      ctx.paint = CWP;
    }
    fn(ctx.genRoot, ctx);
    if (ctx.out) ctx.out.genFocus = focusOf(ctx.genRoot);
    return true;
  }

  global.KiyoGen = {
    build: build, focusOf: focusOf,
    /* shared precision building blocks used by the Kiyo E wheeled cart in cb.js */
    apexModule: apexModule, paramountModule: paramountModule, paramountEarly: paramountEarly,
    intakeGrille: intakeGrille, ventCutout: ventCutout, perfBand: perfBand, fanGuard: fanGuard, hexBolt: hexBolt,
    rivet: rivet, honeycombPlane: honeycombPlane, honeyMat: honeyMat,
    lcdBox: lcdBox, keypad: keypad, operatorStrip: operatorStrip, sideBracket: sideBracket,
    dsubV: dsubV, dsubH: dsubH, coaxJack: coaxJack, nTypeFront: nTypeFront, waterFitting: waterFitting,
    ledLens: ledLens, groundStud: groundStud,
    plateXY: plateXY, plateYZ: plateYZ, seamZ: seamZ, addCaster: addCaster, levelFoot: levelFoot, cartBase: cartBase
  };
})(window);
