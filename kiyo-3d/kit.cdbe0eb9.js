/* =====================================================================
   Kiyo 3D — Geometry / Material Kit (Three.js r128 PBR)
   ===================================================================== */
(function (global) {
  'use strict';
  const K = {};
  const TX = {};   // texture cache

  /* ---------- texture cache ---------- */
  K.tex = function (name) {
    if (!TX[name]) TX[name] = global.KiyoTex[name]();
    return TX[name];
  };
  K.texRep = function (name, rx, ry) {
    const key = name + '@' + rx + 'x' + ry;
    if (!TX[key]) {
      const t = K.tex(name).clone();
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry); t.needsUpdate = true;
      TX[key] = t;
    }
    return TX[key];
  };

  K.dynText = function (str, opts) {
    const key = 'dyn|' + str + '|' + JSON.stringify(opts || {});
    if (!TX[key]) TX[key] = global.KiyoTex.text(str, opts || {});
    return TX[key];
  };

  /* ---------- materials ---------- */
  K.M = {};
  function std(name, o) { K.M[name] = new THREE.MeshStandardMaterial(o); return K.M[name]; }
  K.init = function () {
    if (K._inited) return; K._inited = true;
    const pn = K.tex('paintNoise'), br = K.tex('brushed');
    std('white', { color: 0xecebe4, roughness: 0.72, metalness: 0.05, roughnessMap: pn, bumpMap: pn, bumpScale: 0.0018, envMapIntensity: 0.8 });
    std('ivory', { color: 0xe4dfd1, roughness: 0.74, metalness: 0.05, roughnessMap: pn, bumpMap: pn, bumpScale: 0.0018, envMapIntensity: 0.75 });
    std('light', { color: 0xd9dde1, roughness: 0.72, metalness: 0.06, roughnessMap: pn, bumpMap: pn, bumpScale: 0.0018, envMapIntensity: 0.8 });
    std('greyPanel', { color: 0xb6bcc2, roughness: 0.7, metalness: 0.1, roughnessMap: pn, envMapIntensity: 0.8 });
    std('whiteGloss', { color: 0xf0f1ee, roughness: 0.35, metalness: 0.05, envMapIntensity: 0.9 });
    std('dark', { color: 0x2b3036, roughness: 0.5, metalness: 0.55, roughnessMap: br, envMapIntensity: 0.8 });
    std('frame', { color: 0x6f7880, roughness: 0.5, metalness: 0.8, roughnessMap: br, envMapIntensity: 0.9 });
    std('steel', { color: 0xc6ccd2, roughness: 0.62, metalness: 0.95, roughnessMap: br, envMapIntensity: 1.1 });
    std('steelDark', { color: 0x828b94, roughness: 0.6, metalness: 0.9, roughnessMap: br, envMapIntensity: 1.0 });
    std('alu', { color: 0xaeb6bd, roughness: 0.6, metalness: 0.9, roughnessMap: br, envMapIntensity: 1.05 });
    std('aluDark', { color: 0x343a40, roughness: 0.48, metalness: 0.85, roughnessMap: br, envMapIntensity: 1.0 });
    std('black', { color: 0x15171a, roughness: 0.62, metalness: 0.35, envMapIntensity: 0.6 });
    std('rubber', { color: 0x0c0d0f, roughness: 0.95, metalness: 0.0 });
    std('innerDark', { color: 0x1f242a, roughness: 0.55, metalness: 0.65, roughnessMap: br, envMapIntensity: 0.8 });
    std('copper', { color: 0xc87a44, roughness: 0.28, metalness: 1.0, envMapIntensity: 1.2 });
    std('copperDark', { color: 0x9c5a33, roughness: 0.4, metalness: 1.0, envMapIntensity: 1.1 });
    std('brass', { color: 0xc9a34f, roughness: 0.3, metalness: 1.0, envMapIntensity: 1.1 });
    std('ceramic', { color: 0xe8e3d5, roughness: 0.38, metalness: 0.0, envMapIntensity: 0.8 });
    std('quartz', { color: 0xd2e8f4, roughness: 0.06, metalness: 0.0, transparent: true, opacity: 0.42, envMapIntensity: 1.2, side: THREE.DoubleSide });
    std('acrylic', { color: 0xbfd7e4, roughness: 0.08, metalness: 0.0, transparent: true, opacity: 0.32, envMapIntensity: 1.3 });
    std('glassDark', { color: 0x33434f, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.55, envMapIntensity: 1.4 });
    std('insulation', { color: 0xb9b5a9, roughness: 0.95, metalness: 0.02, bumpMap: pn, bumpScale: 0.004 });
    std('ductSilver', { color: 0xc3c8cd, roughness: 0.42, metalness: 0.7, roughnessMap: pn, envMapIntensity: 1.0 });
    std('brownMount', { color: 0x6c583a, roughness: 0.55, metalness: 0.55, roughnessMap: pn, envMapIntensity: 0.5 });
    std('whiteCable', { color: 0xe4e4df, roughness: 0.6, metalness: 0.05, envMapIntensity: 0.8 });
    std('maroon', { color: 0x7a2e22, roughness: 0.36, metalness: 0.6, envMapIntensity: 0.9 });
    std('maroonDeep', { color: 0x5e2118, roughness: 0.42, metalness: 0.55, envMapIntensity: 0.8 });
    std('seam', { color: 0x4a4e52, roughness: 0.9, metalness: 0.15, envMapIntensity: 0.4 });
    std('deep', { color: 0x0b0d0f, roughness: 0.95, metalness: 0.05, envMapIntensity: 0.25 });
    std('greySleeve', { color: 0x878d94, roughness: 0.88, metalness: 0.04, bumpMap: pn, bumpScale: 0.003, envMapIntensity: 0.5 });
    std('hoseBlue', { color: 0x5d6670, roughness: 0.82, metalness: 0.08, bumpMap: pn, bumpScale: 0.002, envMapIntensity: 0.55 });
    std('redCable', { color: 0x8e2a22, roughness: 0.5, metalness: 0.1 });
    std('pcbGreen', { color: 0x1b6a3a, roughness: 0.48, metalness: 0.12, envMapIntensity: 0.7 });
    std('nickel', { color: 0xd9c8a2, roughness: 0.2, metalness: 1.0, envMapIntensity: 1.25 });
    std('peek', { color: 0x7c4a25, roughness: 0.42, metalness: 0.22, envMapIntensity: 0.7 });
    std('clearTube', { color: 0xe9f1f3, roughness: 0.18, metalness: 0.0, transparent: true, opacity: 0.58, envMapIntensity: 1.1 });
    std('yellow', { color: 0xf2c21c, roughness: 0.45, metalness: 0.05, envMapIntensity: 0.8 });
    std('red', { color: 0xd82b1f, roughness: 0.38, metalness: 0.1, envMapIntensity: 0.9 });
    std('teal', { color: 0x1a8fa3, roughness: 0.5, metalness: 0.1 });
    std('navy', { color: 0x1c3664, roughness: 0.5, metalness: 0.1 });
    std('orange', { color: 0xd97a22, roughness: 0.5, metalness: 0.1 });
    std('violet', { color: 0x6f5bd8, roughness: 0.5, metalness: 0.1 });
    std('silicon', { color: 0x8c99aa, roughness: 0.25, metalness: 0.75, envMapIntensity: 1.1 });
    std('ledGreen', { color: 0x0d3a20, emissive: 0x2ee87a, emissiveIntensity: 1.7, roughness: 0.4 });
    std('ledAmber', { color: 0x3a2a08, emissive: 0xffa51f, emissiveIntensity: 1.6, roughness: 0.4 });
    std('ledRed', { color: 0x3a0c08, emissive: 0xff3b30, emissiveIntensity: 1.6, roughness: 0.4 });
    std('ledBlue', { color: 0x0a2038, emissive: 0x3b9bff, emissiveIntensity: 1.6, roughness: 0.4 });
    std('ledOff', { color: 0x3a4147, roughness: 0.5, metalness: 0.2 });
    K.M.screen = new THREE.MeshBasicMaterial({ map: K.tex('guiScreen') });

    // label decal material factory (cached per texture)
    K._labelMats = {};
  };

  K.labelMat = function (texture, opts) {
    opts = opts || {};
    const key = texture.uuid + '|' + (opts.tone || '') + (opts.opacity || '');
    if (K._labelMats[key]) return K._labelMats[key];
    const m = new THREE.MeshStandardMaterial({
      map: texture, transparent: !opts.opaque, roughness: opts.roughness != null ? opts.roughness : 0.62, metalness: 0.0,
      color: opts.color || 0xffffff, opacity: opts.opacity != null ? opts.opacity : 1,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, envMapIntensity: 0.6
    });
    if (opts.emissive) { m.emissive = new THREE.Color(0x222222); }
    K._labelMats[key] = m;
    return m;
  };

  K.perfMat = function (name, rx, ry, bump) {
    const key = 'perf|' + name + '|' + rx + 'x' + ry;
    if (!K.M[key]) {
      K.M[key] = new THREE.MeshStandardMaterial({
        color: 0xffffff, map: K.texRep(name, rx, ry), roughness: 0.55, metalness: 0.45,
        bumpMap: K.texRep(bump || 'perfBump', rx, ry), bumpScale: 0.004, envMapIntensity: 0.9
      });
    }
    return K.M[key];
  };

  /* ---------- primitive helpers ---------- */
  K.mesh = function (geo, mat, x, y, z, opts) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0);
    opts = opts || {};
    if (opts.rx) m.rotation.x = opts.rx;
    if (opts.ry) m.rotation.y = opts.ry;
    if (opts.rz) m.rotation.z = opts.rz;
    m.castShadow = opts.cast !== undefined ? opts.cast : true;
    m.receiveShadow = opts.receive !== undefined ? opts.receive : false;
    if (opts.name) m.name = opts.name;
    if (opts.part) m.userData.part = opts.part;
    if (opts.parent) opts.parent.add(m);
    return m;
  };
  K.add = function (parent, child) { parent.add(child); return child; };

  /* Beveled rounded box via ExtrudeGeometry (sheet-metal panel). Centered at origin. */
  K.bevelBox = function (w, h, d, opts) {
    opts = opts || {};
    const r = opts.r != null ? opts.r : 0.02;
    let bb = opts.b != null ? opts.b : 0.012;
    bb = Math.min(bb, w / 2.6, h / 2.6, d / 2.6 - 0.0004);
    const shape = new THREE.Shape();
    const hw = Math.max(0.0005, (w - 2 * bb) / 2), hh = Math.max(0.0005, (h - 2 * bb) / 2);
    const rr = Math.max(0.0004, Math.min(r, hw * 0.98, hh * 0.98));
    shape.moveTo(-hw + rr, -hh);
    shape.lineTo(hw - rr, -hh); shape.quadraticCurveTo(hw, -hh, hw, -hh + rr);
    shape.lineTo(hw, hh - rr); shape.quadraticCurveTo(hw, hh, hw - rr, hh);
    shape.lineTo(-hw + rr, hh); shape.quadraticCurveTo(-hw, hh, -hw, hh - rr);
    shape.lineTo(-hw, -hh + rr); shape.quadraticCurveTo(-hw, -hh, -hw + rr, -hh);
    const depth = Math.max(0.0006, d - 2 * bb);
    const seg = opts.seg != null ? opts.seg : 2;
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: depth, bevelEnabled: true, bevelThickness: bb, bevelSize: bb, bevelSegments: seg, curveSegments: opts.curveSeg != null ? opts.curveSeg : 4, steps: 1
    });
    geo.translate(0, 0, -depth / 2);
    geo.computeVertexNormals();
    return geo;
  };

  K.pbox = function (parent, w, h, d, mat, x, y, z, opts) {
    return K.mesh(K.bevelBox(w, h, d, opts), mat, x, y, z, Object.assign({ parent: parent }, opts || {}));
  };

  /* flat plate using ExtrudeGeometry with an arbitrary Shape (L-shape / cutout) */
  K.plate = function (shape, depth, opts) {
    opts = opts || {};
    const bb = opts.b != null ? opts.b : 0.01;
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.001, depth - 2 * bb), bevelEnabled: bb > 0, bevelThickness: bb, bevelSize: bb, bevelSegments: opts.seg || 2, curveSegments: opts.curveSeg || 4, steps: 1
    });
    geo.translate(0, 0, -(depth - 2 * bb) / 2);
    geo.computeVertexNormals();
    return geo;
  };

  K.shapeFromPts = function (pts) {
    const s = new THREE.Shape();
    s.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
    s.closePath();
    return s;
  };

  /* Tube through points (pipes, hoses, cables, handles) */
  K.tubeGeo = function (pts, radius, opts) {
    opts = opts || {};
    const v = pts.map(function (p) { return p.isVector3 ? p : new THREE.Vector3(p[0], p[1], p[2]); });
    const curve = new THREE.CatmullRomCurve3(v, !!opts.closed, opts.curveType || 'catmullrom', opts.tension != null ? opts.tension : 0.5);
    const seg = opts.seg || Math.max(12, Math.round(curve.getLength() / (opts.segLen || 0.07)));
    return new THREE.TubeGeometry(curve, Math.min(160, seg), radius, opts.radial || 10, !!opts.closed);
  };
  K.tube = function (parent, pts, radius, mat, opts) {
    opts = opts || {};
    const m = new THREE.Mesh(K.tubeGeo(pts, radius, opts), mat);
    m.castShadow = opts.cast !== undefined ? opts.cast : true;
    m.receiveShadow = false;
    if (opts.part) m.userData.part = opts.part;
    if (opts.name) m.name = opts.name;
    parent.add(m);
    return m;
  };

  /* Lathe from [[r,y],...] (bottom→top) */
  K.latheGeo = function (profile, seg, opts) {
    opts = opts || {};
    const pts = profile.map(function (p) { return new THREE.Vector2(Math.max(0.0001, p[0]), p[1]); });
    const g = new THREE.LatheGeometry(pts, seg || 40, opts.phiStart || 0, opts.phiLength != null ? opts.phiLength : Math.PI * 2);
    g.computeVertexNormals();
    return g;
  };
  K.lathe = function (parent, profile, seg, mat, x, y, z, opts) {
    opts = opts || {};
    const m = new THREE.Mesh(K.latheGeo(profile, seg, opts), mat);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = opts.cast !== undefined ? opts.cast : true;
    m.receiveShadow = !!opts.receive;
    if (opts.part) m.userData.part = opts.part;
    parent.add(m);
    return m;
  };

  K.cyl = function (parent, rTop, rBot, h, mat, x, y, z, opts) {
    opts = opts || {};
    const g = new THREE.CylinderGeometry(rTop, rBot, h, opts.seg || 32, 1, !!opts.open);
    const m = K.mesh(g, mat, x, y, z, Object.assign({ parent: parent }, opts));
    return m;
  };

  /* U-shaped pull handle (silver tube) mounted on a plane facing +Z (local) */
  K.uHandle = function (parent, w, standoff, radius, mat, x, y, z, opts) {
    opts = opts || {};
    const hw = w / 2;
    const pts = [
      [-hw, 0, 0], [-hw, 0, -standoff * 0.55], [-hw * 0.82, 0, -standoff], [0, 0, -standoff * 1.0],
      [hw * 0.82, 0, -standoff], [hw, 0, -standoff * 0.55], [hw, 0, 0]
    ];
    // orient: handle bar along local X, mounted so standoff extends toward -Z from handle plane z
    // For a vertical handle (bar along Y) caller rotates rz = PI/2
    const g = K.tubeGeo(pts, radius || 0.012, { seg: 28, radial: 10 });
    const m = new THREE.Mesh(g, mat || K.M.steel);
    m.position.set(x, y, z);
    m.castShadow = true;
    if (opts.rx) m.rotation.x = opts.rx;
    if (opts.ry) m.rotation.y = opts.ry;
    if (opts.rz) m.rotation.z = opts.rz;
    parent.add(m);
    // base escutcheons
    const dg = new THREE.CylinderGeometry(radius * 1.9, radius * 1.9, 0.012, 12);
    dg.rotateX(Math.PI / 2);
    [-hw, hw].forEach(function (dx) {
      const d = new THREE.Mesh(dg, mat || K.M.steel);
      d.position.set(dx, 0, 0.004);
      m.add(d);
    });
    return m;
  };

  /* generic U handle between two feet, offset outward along `out` (orientation independent) */
  K.handle = function (parent, pA, pB, out, standoff, radius, mat) {
    const a = new THREE.Vector3(pA[0], pA[1], pA[2]), b = new THREE.Vector3(pB[0], pB[1], pB[2]);
    const o = new THREE.Vector3(out[0], out[1], out[2]).normalize().multiplyScalar(standoff);
    const lerp = function (t) { return a.clone().lerp(b, t); };
    const pts = [
      a.clone(), a.clone().add(o.clone().multiplyScalar(0.5)), a.clone().lerp(b, 0.14).add(o),
      lerp(0.5).add(o.clone().multiplyScalar(1.06)), a.clone().lerp(b, 0.86).add(o),
      b.clone().add(o.clone().multiplyScalar(0.5)), b.clone()
    ];
    const m = new THREE.Mesh(K.tubeGeo(pts, radius || 0.011, { seg: 30, radial: 10 }), mat || K.M.steel);
    m.castShadow = true; parent.add(m);
    const dg = new THREE.CylinderGeometry(radius * 2.0, radius * 2.0, 0.012, 12);
    dg.rotateX(Math.PI / 2);
    [a, b].forEach(function (p) {
      const d = new THREE.Mesh(dg, mat || K.M.steel);
      d.position.copy(p); d.lookAt(p.clone().add(new THREE.Vector3(out[0], out[1], out[2])));
      parent.add(d);
    });
    return m;
  };

  /* ring / torus */
  K.torus = function (parent, R, r, mat, x, y, z, opts) {
    opts = opts || {};
    const g = new THREE.TorusGeometry(R, r, opts.tub || 12, opts.seg || 36, opts.arc || Math.PI * 2);
    const m = new THREE.Mesh(g, mat);
    m.position.set(x || 0, y || 0, z || 0);
    if (opts.rx) m.rotation.x = opts.rx;
    if (opts.ry) m.rotation.y = opts.ry;
    if (opts.rz) m.rotation.z = opts.rz;
    m.castShadow = opts.cast !== undefined ? opts.cast : true;
    if (opts.part) m.userData.part = opts.part;
    parent.add(m);
    return m;
  };

  /* small bolt / screw head disc facing +Z */
  K.screw = function (parent, x, y, z, r, opts) {
    opts = opts || {};
    const g = new THREE.CylinderGeometry(r || 0.008, r || 0.008, 0.008, 8);
    g.rotateX(Math.PI / 2);
    const m = new THREE.Mesh(g, opts.mat || K.M.steelDark);
    m.position.set(x, y, z); m.castShadow = false;
    if (opts.part) m.userData.part = opts.part;
    parent.add(m);
    return m;
  };

  /* hex-head bolt with shared geometry cache. axis: 'z' (default) | 'x' | 'y' */
  K._boltGeo = {};
  K.bolt = function (parent, x, y, z, r, opts) {
    opts = opts || {};
    r = r || 0.008;
    const axis = opts.axis || 'z';
    const key = axis + '|' + r.toFixed(4);
    if (!K._boltGeo[key]) {
      const g = new THREE.CylinderGeometry(r, r * 1.04, r * 0.92, 6);
      if (axis === 'z') g.rotateX(Math.PI / 2);
      else if (axis === 'x') g.rotateZ(Math.PI / 2);
      K._boltGeo[key] = g;
    }
    const m = new THREE.Mesh(K._boltGeo[key], opts.mat || K.M.steelDark);
    m.position.set(x, y, z);
    if (opts.rz) m.rotation.z = opts.rz;
    m.castShadow = false; m.receiveShadow = false;
    if (opts.part) m.userData.part = opts.part;
    parent.add(m);
    return m;
  };

  /* decal plane facing +Z (or rotated) */
  K.decal = function (parent, texture, w, h, x, y, z, opts) {
    opts = opts || {};
    const g = new THREE.PlaneGeometry(w, h);
    const m = new THREE.Mesh(g, K.labelMat(texture, opts));
    m.position.set(x, y, z);
    if (opts.rx) m.rotation.x = opts.rx;
    if (opts.ry) m.rotation.y = opts.ry;
    if (opts.rz) m.rotation.z = opts.rz;
    m.castShadow = false; m.receiveShadow = false;
    if (opts.part) m.userData.part = opts.part;
    parent.add(m);
    return m;
  };

  /* box helper for purely structural hidden parts */
  K.b = function (parent, w, h, d, mat, x, y, z, opts) {
    opts = opts || {};
    const m = K.mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, Object.assign({ parent: parent }, opts));
    return m;
  };

  global.KiyoKit = K;
})(window);
