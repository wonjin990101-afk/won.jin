/* =====================================================================
   Kiyo 3D — Cluster Tool v29
   EFEM / Load Locks (V자 사선) / VTM (정육각 금속 진공 챔버 + 원형 로봇 리드) /
   PM towers (4-PM 60° 등간격) / EFEM-side AC Rack
   World frame: Y up, floor y=0, EFEM front faces -Z (world)
   기준 도면: downloads/kiyo-research/kiyo-cx-p3.png (SL Semi Kiyo CX Top view)
   ===================================================================== */
(function (global) {
  'use strict';
  const K = global.KiyoKit;
  const M = K.M;

  /* ---------- v28 shared cluster layout (도면 kiyo-cx-p3.png 실측 비율) ---------- */
  const LAY = {
    A: 1.44,                  // VTM apothem (center → facet plane)
    valve: 0.16,              // gate-valve housing protrusion beyond each facet
    llW: 0.72, llL: 0.70,     // Load Lock chamber (width × length) — outer face lands on EFEM rear
    efemZ: -2.10, efemD: 1.05 // EFEM center z / depth (rear face at efemZ + D/2)
  };

  const VERSIONS = [
    {
      id: 'kiyo', chip: '2300 Kiyo', sub: '2004–2006 · 65 nm~', name: '2300® Versys® Kiyo®', era: '2004–2006',
      paint: 'ivory', accentMat: 'navy', accentHex: '#2a4a8f', lp: 3, pmAngles: [90, 30, -30, -90], model: '2300', ffu: 'classic', tower: 3, gen: 'lvbp', genKind: 'simple',
      pmR: 2.10, llAngle: 30,
      blurb: 'Lam의 1세대 2300 Kiyo(2004년). 대칭형 TCP 챔버·정전 척·독립 공정 튜닝을 기반으로 65nm급 전도체 식각을 겨냥한 클러스터 식각 시스템이다.',
      apps: ['STI', '게이트 / 폴리-Si 식각', '하드마스크', 'HK/MG'],
      samsung: 'Lam 공식 제품군의 1세대 Kiyo로, 65nm급 전도체 식각 라인에 공급된 세대다.',
      sig: ['아이보리 패널 + 네이비 포인트 띠', '3-wide EFEM + 클래식 FFU', '4-PM(좌·좌·우·우) + 3단 타워']
    },
    {
      id: 'k45', chip: 'Versys Kiyo45', sub: '2006–2007 · 45 nm~', name: '2300® Versys® Kiyo45™', era: '2006–2007',
      paint: 'ivory', accentMat: 'navy', accentHex: '#263f7d', lp: 3, pmAngles: [90, 30, -30, -90], model: '2300 e4', ffu: 'classic', tower: 3, gen: 'lvbp', genKind: 'sidepods',
      pmR: 2.10, llAngle: 30,
      blurb: 'Versys Kiyo45 — 45nm급 전도체 식각용 모델. Kiyo의 대칭 챔버·ESC·독립 튜닝을 계승하고, 하부 전원부를 좌·우 AC 타워와 소형 RF 카트로 분리했다.',
      apps: ['STI', '게이트', '하드마스크', '소스/드레인'],
      samsung: 'Lam 공식 제품군(Versys Kiyo45)에 포함된 45nm급 전도체 식각 세대다.',
      sig: ['아이보리 패널 + 네이비 띠', '좌·우 수직 AC 타워 + 소형 RF 카트', '2-zone ESC · center+edge 인젝터', '4-PM + 3 로드포트']
    },
    {
      id: 'c', chip: 'Kiyo C', sub: '2008~ · 3x nm', name: '2300® Kiyo® C Series', era: '2008~',
      paint: 'light', accentMat: 'teal', accentHex: '#1597a3', lp: 3, pmAngles: [90, 30, -30, -90], model: '2300 e4', ffu: 'classic', tower: 3, gen: 'lvbp', genKind: 'sloped',
      pmR: 2.10, llAngle: 30,
      blurb: 'Kiyo C Series — 3x nm급 전도체 식각 세대. 동심 TCP 코일·2-zone ESC·Center/Edge 가스 분배로 CD 균일도와 멀티패터닝 대응력을 높였다.',
      apps: ['멀티패터닝', 'HK/MG', '하드마스크', 'STI'],
      samsung: 'Lam 공식 제품군(Kiyo C Series)에 포함된 3x nm 세대로, 멀티패터닝·HK/MG 공정을 겨냥했다.',
      sig: ['라이트그레이 + 청록(Teal) 포인트', '경사 전면 RF 카트 + 수직 제어 랙', '2-zone ESC · 동심 TCP 코일', '4-PM + 3 로드포트']
    },
    {
      id: 'e', chip: 'Kiyo E', sub: '2010~ · 32/22 nm', name: '2300® Kiyo® E Series', era: '2010~',
      paint: 'white', accentMat: 'teal', accentHex: '#2aa3c9', lp: 3, pmAngles: [90, 30, -30, -90], model: '2300 e5', ffu: 'classic', tower: 3, gen: 'hvbp', genKind: 'wheeled',
      pmR: 2.10, llAngle: 30,
      blurb: '2300 Kiyo E Series — Enhanced 세대. 32/22nm 멀티패터닝(SADP/SAQP)을 위해 펄스 플라즈마·고속 매칭·고속 가스 스위칭을 강화했다.',
      apps: ['멀티패터닝(SADP/SAQP)', 'FinFET', '게이트', 'STI'],
      samsung: 'Lam 공식 제품군에 포함된 E Series로, 32/22nm 멀티패터닝 공정의 CD 균일도와 생산성을 겨냥했다.',
      sig: ['화이트 + 청록 포인트 · 2300e5 EFEM', '고속 매처 + 아치형 RF 하네스', '4-zone ESC + 후면 He 냉각']
    },
    {
      id: 'f', chip: 'Kiyo F', sub: '2014~ · 3D NAND', name: '2300® Kiyo® F Series', era: '2014~',
      paint: 'white', accentMat: 'orange', accentHex: '#e08a2e', lp: 3, pmAngles: [90, 30, -30, -90], model: '2300 e5', ffu: 'classic', tower: 3, gen: 'hvbp', genKind: 'integrated',
      pmR: 2.10, llAngle: 30,
      blurb: '2300 Kiyo F Series(2014년) — 3D NAND·멀티패터닝용 세대. 양산 가능한 원자층 식각(ALE)을 도입하고 Hydra™ 균일도·인시추 식각·Waferless Auto-Clean 등을 통합했다.',
      apps: ['3D NAND', '멀티패터닝', 'ALE(원자층 식각)', 'DRAM 고종횡비'],
      samsung: 'Lam 공식 연혁 기준, 양산 가능한 ALE를 도입한 3D NAND·멀티패터닝 대응 세대다.',
      sig: ['화이트 + 오렌지 포인트 · 2300e5 EFEM', 'Hydra™ Uniformity System 마이크로존 히터', 'ALE(원자층 식각) 대응 · 4-zone ESC', '853-038269-624 통합 하부 섀시']
    },
    {
      id: 'gx', chip: 'Kiyo G · GX', sub: '2018~ · 5/7 nm FinFET', name: '2300® Kiyo® GX', era: '2018~2021',
      paint: 'white', accentMat: 'violet', accentHex: '#8a7dff', lp: 4, pmAngles: [45, 90, 135, -45, -90, -135], model: '2300 e6', ffu: 'n2', tower: 4, gen: 'hvbp', genKind: 'dualrack',
      pmR: 2.40, llAngle: 14, rackD: 0.58, rackZ: -0.25,
      blurb: '2300 Kiyo GX — 2300e6 기반 6-챔버 고생산성 세대. 4-wide EFEM·4 로드포트와 6-PM 클러스터로 처리량을 높이고 Hydra™·Corvus™·plasma-enhanced ALE를 통합했다.',
      apps: ['FinFET 핀/게이트', 'SAC(Self-Aligned Contact)', 'DRAM 1a/1b', '3D NAND 고생산성'],
      samsung: 'Lam 공식 제품군(Kiyo G Series)의 고생산성 6-PM 구성으로, FinFET·차세대 DRAM·3D NAND의 고종횡비 식각을 겨냥한다.',
      sig: ['4-wide N2 Purge EFEM + 4 로드포트', '6-PM(좌 3 · 우 3) + 금속 다각 VTM', '풀폭 랙 섀시 + Bias Gen 1·2 듀얼 랙', 'R-O-G-B 4단 타워 · 2300e6']
    }
  ];

  /* =========================================================
     geometry helpers (v28)
     ========================================================= */
  /* regularish convex polygon from facet-normal angles (deg, dir = (sin a, cos a)) with common apothem A */
  function facetPoly(facets, A) {
    const asc = facets.slice().sort(function (a, b) { return a - b; });
    const n = asc.length, out = [];
    for (let i = 0; i < n; i++) {
      const a = asc[i], b = (i === n - 1 ? asc[0] + 360 : asc[i + 1]);
      const mid = ((a + b) / 2) * Math.PI / 180;
      const r = A / Math.cos(((b - a) / 2) * Math.PI / 180);
      out.push([Math.sin(mid) * r, Math.cos(mid) * r]);
    }
    return out;
  }
  /* vertical prism from XZ points, y0..y1, beveled. Optional circular hole (radius holeR) through it. */
  function prismGeoXZ(pts2D, y0, y1, bevel, holeR) {
    const shape = new THREE.Shape();
    pts2D.forEach(function (p, i) { if (i === 0) shape.moveTo(p[0], -p[1]); else shape.lineTo(p[0], -p[1]); });
    shape.closePath();
    if (holeR) {
      const hp = new THREE.Path();
      hp.absarc(0, 0, holeR, 0, Math.PI * 2, true);
      shape.holes.push(hp);
    }
    const b = bevel != null ? bevel : 0.018;
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.01, (y1 - y0) - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b,
      bevelSegments: 2, curveSegments: 24, steps: 1
    });
    geo.rotateX(-Math.PI / 2);          // (x, ys, ze) → (x, ze, −ys); shape ys = −z  ⇒ world z = z
    geo.translate(0, y0 + b, 0);
    geo.computeVertexNormals();
    return geo;
  }
  function prismMesh(parent, pts2D, y0, y1, bevel, mat, part, holeR) {
    const m = new THREE.Mesh(prismGeoXZ(pts2D, y0, y1, bevel, holeR), mat);
    m.castShadow = true; m.receiveShadow = true;
    if (part) m.userData.part = part;
    parent.add(m);
    return m;
  }
  function facetList(V) {
    const llDeg = V.llAngle;
    const list = V.pmAngles.slice();
    list.push(180 - llDeg, 180 + llDeg);
    // v29: 4-PM 기종은 PM 4면(90,30,-30,-90) + LL 2면(150,210) = 정육각형(6면) 그대로.
    // 6-PM(GX)만 도면 없이 v28 배치 유지 — 0° 뒤쪽 facet을 추가한다(180°는 llDeg>=20일 때만).
    if (V.pmAngles.length > 4) {
      list.push(0);
      if (llDeg >= 20) list.push(180);     // flat front blank facet (도면 VTM 정면 플랜지)
    }
    const set = {};
    list.forEach(function (a) { a = ((a % 360) + 360) % 360; set[a.toFixed(2)] = a; });
    return Object.keys(set).map(function (k) { return set[k]; }).sort(function (a, b) { return a - b; });
  }
  function fpt(angDeg, r) {                 // polar (deg from +Z toward +X) → [x, z]
    const a = angDeg * Math.PI / 180;
    return [Math.sin(a) * r, Math.cos(a) * r];
  }
  function vmat(name, opts) {               // cached ad-hoc materials
    if (!K._vmat) K._vmat = {};
    if (!K._vmat[name]) K._vmat[name] = new THREE.MeshStandardMaterial(opts);
    return K._vmat[name];
  }

  /* =========================================================
     EFEM — built in local frame with front face at +Z
     (then rotated 180° in the cluster so it faces world -Z)
     ========================================================= */
  function buildEfem(V) {
    const g = new THREE.Group(); g.name = 'EFEM';
    const paint = M[V.paint] || M.white;
    const lp = V.lp;
    const W = lp === 4 ? 4.0 : 3.3;      // cabinet width (after Gemini 1st review)
    const H = lp === 4 ? 3.0 : 2.85;     // cabinet height (tall cleanroom header)
    const D = LAY.efemD, z0 = D / 2;

    K.pbox(g, W - 0.06, 0.12, D - 0.03, M.greyPanel, 0, 0.06, 0, { r: 0.012, b: 0.008 });             // plinth
    K.pbox(g, W, H - 0.20, D, paint, 0, 0.12 + (H - 0.20) / 2, 0, { r: 0.05, b: 0.025, seg: 3, part: 'efem' });
    K.pbox(g, W + 0.02, 0.09, D + 0.04, paint, 0, H - 0.045, 0, { r: 0.03, b: 0.016, part: 'efem' });  // top cap
    [-W * 0.32, W * 0.32].forEach(function (x) {
      K.pbox(g, 0.012, H - 0.3, 0.012, M.greyPanel, x, 0.12 + (H - 0.2) / 2, z0 + 0.004, { r: 0.003, b: 0.002, cast: false });
    });

    /* --- top perforated grille (wide, centered) --- */
    const Wg = W * 0.46, Hg = 0.52, gx = -W * 0.06, gy = H - 0.50;
    const gr = new THREE.Mesh(new THREE.PlaneGeometry(Wg, Hg), K.perfMat('perfGrille', +(Wg * 6.5).toFixed(1), +(Hg * 6.5).toFixed(1)));
    gr.position.set(gx, gy, z0 + 0.006); g.add(gr);
    [[0, Hg / 2 + 0.012, Wg + 0.05, 0.024], [0, -Hg / 2 - 0.012, Wg + 0.05, 0.024]].forEach(function (s) {
      K.pbox(g, s[2], s[3], 0.02, M.greyPanel, gx + s[0], gy + s[1], z0 + 0.006, { r: 0.005, b: 0.004, cast: false });
    });
    [-Wg / 2 - 0.012, Wg / 2 + 0.012].forEach(function (dx) {
      K.pbox(g, 0.024, Hg + 0.05, 0.02, M.greyPanel, gx + dx, gy, z0 + 0.006, { r: 0.005, b: 0.004, cast: false });
    });

    /* --- Lam RESEARCH logo + model badge + accent stripe --- */
    K.decal(g, K.tex('lamLogo'), 0.70, 0.31, -W / 2 + 0.60, H - 0.24, z0 + 0.012);
    const badge = K.dynText(V.model, { w: 512, h: 120, color: '#4b5056', align: 'left', size: 80, weight: '700', pad: 14 });
    K.decal(g, badge, 0.58, 0.135, -W / 2 + 1.00, 1.69, z0 + 0.012);
    K.pbox(g, W - 0.14, 0.032, 0.014, M[V.accentMat], 0, 1.845, z0 + 0.004, { r: 0.005, b: 0.004, cast: false });
    K.decal(g, K.tex('lamKiyo'), 0.30, 0.066, -W / 2 + 0.36, 0.33, z0 + 0.012);

    /* --- load ports + FOUPs --- */
    const S = 0.66;
    for (let i = 0; i < lp; i++) {
      const x = (i - (lp - 1) / 2) * S;
      const lpT = K.dynText('LP' + (i + 1), { w: 256, h: 96, color: '#3a3f45', size: 64, weight: '800' });
      K.decal(g, lpT, 0.18, 0.068, x, 1.605, z0 + 0.012);
      [-0.06, -0.022, 0.022, 0.06].forEach(function (dx, k) {
        const mats = [M.ledGreen, M.ledGreen, (i === 2 ? M.ledAmber : M.ledGreen), M.ledOff];
        const l = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.008, 10).rotateX(Math.PI / 2), mats[k]);
        l.position.set(x + dx, 1.548, z0 + 0.012); g.add(l);
      });
      K.pbox(g, 0.54, 0.50, 0.026, M.greyPanel, x, 1.245, z0 + 0.005, { r: 0.016, b: 0.008, cast: false });
      K.pbox(g, 0.47, 0.43, 0.024, M.light, x, 1.245, z0 + 0.024, { r: 0.016, b: 0.008, part: 'loadport' });
      [-0.165, 0.165].forEach(function (dx) {
        const kn = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.016, 18).rotateX(Math.PI / 2), M.steelDark);
        kn.position.set(x + dx, 1.365, z0 + 0.038); g.add(kn);
        const kc = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 10).rotateX(Math.PI / 2), M.dark);
        kc.position.set(x + dx, 1.365, z0 + 0.042); g.add(kc);
      });
      K.decal(g, K.tex('labelStrip'), 0.12, 0.03, x, 1.10, z0 + 0.039);
      K.pbox(g, 0.56, 0.055, 0.46, M.steel, x, 0.975, z0 + 0.20, { r: 0.016, b: 0.01, part: 'loadport' });
      K.pbox(g, 0.48, 0.014, 0.36, M.dark, x, 1.008, z0 + 0.21, { r: 0.005, b: 0.004, cast: false });
      K.pbox(g, 0.30, 0.012, 0.03, M.steelDark, x, 0.975, z0 + 0.435, { r: 0.004, b: 0.003, cast: false });

      const f = new THREE.Group(); f.position.set(x, 1.016, z0 + 0.21); f.userData.part = 'foup'; g.add(f);
      K.pbox(f, 0.44, 0.56, 0.42, M.white, 0, 0.29, 0, { r: 0.05, b: 0.03, seg: 3, part: 'foup' });
      K.pbox(f, 0.455, 0.075, 0.435, M.steel, 0, 0.575, 0, { r: 0.03, b: 0.02, part: 'foup' });
      K.handle(f, [-0.09, 0.615, 0], [0.09, 0.615, 0], [0, 1, 0], 0.04, 0.012, M.dark);
      [-0.18, 0.18].forEach(function (dx) {
        K.pbox(f, 0.03, 0.03, 0.02, M.dark, dx, 0.598, 0.20, { r: 0.006, b: 0.004, cast: false });
      });
      const inner = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.20), M.glassDark); inner.position.set(0, 0.40, 0.2115); f.add(inner);
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.20), M.acrylic); win.position.set(0, 0.40, 0.214); f.add(win);
      K.decal(f, K.tex('warnYellow'), 0.115, 0.045, -0.08, 0.215, 0.213);
      K.decal(f, K.tex('foupLabel'), 0.13, 0.13, 0.085, 0.245, 0.213);
      K.pbox(f, 0.045, 0.045, 0.008, M.dark, 0, 0.095, 0.212, { r: 0.004, b: 0.003, cast: false });
      [-0.12, 0.12].forEach(function (dx) {
        K.pbox(f, 0.012, 0.36, 0.012, M.greyPanel, dx - 0.10, 0.30, 0.212, { r: 0.004, b: 0.003, cast: false });
      });
    }

    /* --- operator GUI monitor + shelf + EMO at waist height (viewer's left) --- */
    const xm = -W / 2 + 0.42;
    const mg = new THREE.Group(); mg.position.set(xm, 1.41, z0 + 0.10); mg.rotation.y = 0.24; g.add(mg);
    K.pbox(mg, 0.46, 0.35, 0.05, M.dark, 0, 0, 0, { r: 0.02, b: 0.014, part: 'gui' });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.40, 0.285), K.M.screen); scr.position.set(0, 0.012, 0.0265); mg.add(scr);
    K.tube(g, [[xm + 0.18, 1.41, z0 + 0.08], [xm + 0.26, 1.41, z0 + 0.03], [xm + 0.30, 1.54, z0 + 0.0]], 0.024, M.steelDark, { segLen: 0.1 });
    K.pbox(g, 0.46, 0.03, 0.32, M.light, xm + 0.02, 1.02, z0 + 0.18, { r: 0.01, b: 0.008, part: 'gui' });
    K.pbox(g, 0.36, 0.026, 0.14, M.dark, xm + 0.02, 1.053, z0 + 0.21, { r: 0.01, b: 0.006 });
    const keys = new THREE.Mesh(new THREE.PlaneGeometry(0.33, 0.11), K.labelMat(K.tex('keys'), { opaque: true }));
    keys.rotation.x = -Math.PI / 2; keys.position.set(xm + 0.02, 1.067, z0 + 0.21); g.add(keys);
    K.pbox(g, 0.08, 0.17, 0.045, M.dark, xm - 0.27, 1.24, z0 + 0.07, { r: 0.012, b: 0.008 });
    K.tube(g, [[xm - 0.27, 1.325, z0 + 0.06], [xm - 0.26, 1.44, z0 + 0.05], [xm - 0.22, 1.55, z0 + 0.03]], 0.008, M.rubber, { segLen: 0.08, radial: 8 });
    // RFID / status panel + stainless floor guard box
    K.pbox(g, 0.16, 0.20, 0.02, M.dark, xm, 0.62, z0 + 0.012, { r: 0.01, b: 0.006 });
    K.pbox(g, 0.34, 0.10, 0.30, M.steel, -W / 2 + 0.36, 0.05, z0 + 0.14, { r: 0.015, b: 0.01 });
    // EMO box + red mushroom
    const ex = -W / 2 + 0.17;
    K.pbox(g, 0.17, 0.17, 0.075, M.yellow, ex, 1.66, z0 + 0.034, { r: 0.018, b: 0.012, part: 'emo' });
    const emoRing = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.016, 22).rotateX(Math.PI / 2), M.black); emoRing.position.set(ex, 1.66, z0 + 0.078); g.add(emoRing);
    const emo = K.lathe(g, [[0.001, 0], [0.05, 0], [0.05, 0.022], [0.036, 0.036], [0.001, 0.04]], 24, M.red, ex, 1.66, z0 + 0.08);
    emo.rotation.x = Math.PI / 2;

    /* --- side vents (right side; left side is covered by the AC Rack) --- */
    const sv = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.90), K.perfMat('perfWhite', 3, 7));
    sv.rotation.y = Math.PI / 2; sv.position.set(W / 2 + 0.004, 1.45, 0.0); g.add(sv);
    const sv2 = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.90), K.perfMat('perfWhite', 3, 7));
    sv2.rotation.y = -Math.PI / 2; sv2.position.set(-W / 2 - 0.004, 1.45, 0.0); g.add(sv2);

    /* --- signal tower(s) --- */
    function tower(x) {
      const t = new THREE.Group(); t.position.set(x, H, 0.04); g.add(t);
      K.cyl(t, 0.04, 0.04, 0.06, M.dark, 0, 0.03, 0, { seg: 20 });
      K.cyl(t, 0.022, 0.022, 0.14, M.steelDark, 0, 0.13, 0, { seg: 14 });
      const cols = [M.ledGreen, M.ledAmber, M.ledRed];
      if (V.tower === 4) cols.push(M.ledBlue);
      cols.forEach(function (m, i) {
        K.cyl(t, 0.048, 0.048, 0.068, m, 0, 0.235 + i * 0.078, 0, { seg: 22 });
        K.cyl(t, 0.05, 0.05, 0.012, M.dark, 0, 0.272 + i * 0.078, 0, { seg: 22, cast: false });
      });
      K.cyl(t, 0.05, 0.05, 0.022, M.dark, 0, 0.235 + cols.length * 0.078, 0, { seg: 22 });
    }
    tower(-W / 2 + 0.30);
    if (V.tower === 4) tower(W / 2 - 0.30);

    /* --- top FFU / N2 purge --- */
    if (V.ffu === 'n2') {
      [-W * 0.25, 0.35, W * 0.25].forEach(function (x) {
        K.pbox(g, 0.9, 0.12, 0.68, M.light, x, H + 0.06, 0, { r: 0.03, b: 0.015 });
      });
      K.tube(g, [[-W / 2 + 0.2, H + 0.04, 0.34], [0, H + 0.07, 0.36], [W / 2 - 0.2, H + 0.04, 0.34]], 0.028, M.steel, { segLen: 0.15, radial: 10 });
      K.tube(g, [[-W / 2 + 0.2, H + 0.04, -0.34], [0, H + 0.07, -0.36], [W / 2 - 0.2, H + 0.04, -0.34]], 0.028, M.steel, { segLen: 0.15, radial: 10 });
    } else {
      [-W * 0.2, W * 0.2].forEach(function (x) {
        K.pbox(g, W * 0.32, 0.10, 0.68, M.light, x, H + 0.05, 0, { r: 0.03, b: 0.015 });
      });
    }
    // v28: overhead conduits now land on a junction box at the EFEM rear-top edge
    // (the VTM moved closer to the EFEM, so the old long runs to the VTM lid are gone)
    K.pbox(g, 0.30, 0.16, 0.22, M.greyPanel, -0.42, H + 0.02, -D / 2 + 0.16, { r: 0.02, b: 0.01 });
    K.pbox(g, 0.30, 0.16, 0.22, M.greyPanel, 0.46, H + 0.02, -D / 2 + 0.16, { r: 0.02, b: 0.01 });
    K.tube(g, [[-0.55, H + 0.02, -0.30], [-0.52, H + 0.10, -0.42], [-0.44, H + 0.04, -D / 2 + 0.20]], 0.035, M.steelDark, { segLen: 0.12 });
    K.tube(g, [[0.60, H + 0.02, -0.30], [0.56, H + 0.08, -0.42], [0.47, H + 0.04, -D / 2 + 0.20]], 0.028, M.rubber, { segLen: 0.12 });
    // rear face details (seen in the cluster rear view)
    const bv = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.52), K.perfMat('perfGrille', 5, 3));
    bv.rotation.y = Math.PI; bv.position.set(0.15, H - 0.78, -z0 - 0.005); g.add(bv);
    K.pbox(g, W - 0.5, 0.07, 0.09, M.greyPanel, 0, 1.18, -z0 - 0.045, { r: 0.015, b: 0.008 });
    K.pbox(g, 1.1, 0.55, 0.03, M.light, -W * 0.28, 1.95, -z0 - 0.01, { r: 0.02, b: 0.01 });

    return g;
  }

  /* =========================================================
     v28: Load Lock (LL-A / LL-B) — V자 사선 배치
     Local frame: +Z points toward the VTM center, −Z toward EFEM.
     ========================================================= */
  function buildLoadLock(name, angRad, rll, vtmZ) {
    const ll = new THREE.Group(); ll.name = 'LoadLock-' + name;
    const a = angRad;
    ll.position.set(Math.sin(a) * rll, 0, vtmZ + Math.cos(a) * rll);
    ll.rotation.y = a + Math.PI;            // local +Z → toward VTM center

    const W = LAY.llW, L = LAY.llL;
    const bodyMat = vmat('llAlu', { color: 0x9fa8b0, roughness: 0.5, metalness: 0.92, roughnessMap: K.tex('brushed'), envMapIntensity: 1.05 });
    const lidMat = vmat('llLid', { color: 0x7f888f, roughness: 0.5, metalness: 0.88, roughnessMap: K.tex('brushed'), envMapIntensity: 1.0 });

    // main vacuum chamber body (y 0.885 .. 1.585)
    K.pbox(ll, W, 0.70, L, bodyMat, 0, 1.235, 0, { r: 0.045, b: 0.02, seg: 2, part: 'loadlock' });
    // flange rim top & bottom
    K.pbox(ll, W + 0.06, 0.055, L + 0.06, M.steel, 0, 1.578, 0, { r: 0.022, b: 0.010, part: 'loadlock' });
    K.pbox(ll, W + 0.05, 0.05, L + 0.05, M.steelDark, 0, 0.895, 0, { r: 0.02, b: 0.010, part: 'loadlock' });
    // grey anodized top lid plate (도면의 회색 사각 리드)
    K.pbox(ll, W - 0.10, 0.045, L - 0.10, lidMat, 0, 1.617, 0, { r: 0.03, b: 0.012, part: 'loadlock' });
    // corner bolts on lid
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (s) {
      K.bolt(ll, s[0] * (W / 2 - 0.10), 1.643, s[1] * (L / 2 - 0.10), 0.016, { axis: 'y', mat: M.steelDark, part: 'loadlock' });
      K.bolt(ll, s[0] * (W / 2 - 0.20), 1.643, s[1] * (L / 2 - 0.20), 0.011, { axis: 'y', mat: M.steelDark, part: 'loadlock' });
    });
    // central round viewport (glass) on the lid
    K.lathe(ll, [[0.13, 0], [0.175, 0], [0.175, 0.03], [0.15, 0.04], [0.13, 0.035], [0.13, 0]], 32, M.steel, 0, 1.640, 0.02, { part: 'loadlock' });
    const win = new THREE.Mesh(new THREE.CircleGeometry(0.132, 32), vmat('vtmGlass', { color: 0x223441, roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.42, envMapIntensity: 1.5, side: THREE.DoubleSide }));
    win.rotation.x = -Math.PI / 2; win.position.set(0, 1.678, 0.02); win.userData.part = 'loadlock'; ll.add(win);
    // name decal on the lid
    K.decal(ll, K.dynText(name, { w: 256, h: 96, color: '#20262b', size: 64, weight: '800', bg: '#c9ced3' }), 0.22, 0.082, 0, 1.641, -0.245, { rx: -Math.PI / 2, part: 'loadlock' });
    // two small lifting handles on top
    K.handle(ll, [-0.22, 1.642, 0.26], [0.22, 1.642, 0.26], [0, 1, 0], 0.055, 0.013, M.steel);
    // N2 vent valve on top rear corner
    K.pbox(ll, 0.11, 0.09, 0.13, M.steelDark, 0.22, 1.676, -0.22, { r: 0.015, b: 0.008, part: 'loadlock' });
    K.cyl(ll, 0.03, 0.03, 0.12, M.steel, 0.22, 1.74, -0.22, { seg: 14, rx: Math.PI / 2, part: 'loadlock' });
    K.tube(ll, [[0.22, 1.70, -0.30], [0.10, 1.70, -0.40], [-0.05, 1.66, -0.42]], 0.022, M.steel, { segLen: 0.08, radial: 10, part: 'loadlock' });
    // outer slit valve (EFEM side, local −Z)
    K.pbox(ll, 0.44, 0.20, 0.055, M.dark, 0, 1.30, -L / 2 - 0.025, { r: 0.014, b: 0.008, part: 'loadlock' });
    K.pbox(ll, 0.16, 0.26, 0.14, M.steelDark, 0.30, 1.30, -L / 2 - 0.035, { r: 0.02, b: 0.008, part: 'loadlock' });
    K.cyl(ll, 0.05, 0.05, 0.16, M.aluDark, 0.40, 1.30, -L / 2 - 0.035, { seg: 18, part: 'loadlock' });
    // inner flange collar (mates the VTM gate valve face)
    K.pbox(ll, W - 0.08, 0.42, 0.035, M.alu, 0, 1.30, L / 2 + 0.012, { r: 0.018, b: 0.008, part: 'loadlock' });
    // side ribs + label plate (outer −X side)
    K.decal(ll, K.dynText('LOAD LOCK ' + name, { w: 512, h: 96, color: '#e8ecef', size: 44, weight: '800', bg: '#2b3035' }), 0.34, 0.064, -W / 2 - 0.006, 1.42, 0.05, { ry: -Math.PI / 2, part: 'loadlock' });
    // support legs + base + foreline
    [[-0.24, 1], [0.24, 1], [-0.24, -1], [0.24, -1]].forEach(function (p) {
      K.pbox(ll, 0.075, 0.875, 0.075, M.steelDark, p[0], 0.438, p[1] * (L / 2 - 0.10), { r: 0.012, b: 0.006, part: 'loadlock' });
    });
    K.pbox(ll, W + 0.02, 0.045, L + 0.02, M.frame, 0, 0.028, 0, { r: 0.012, b: 0.008, part: 'loadlock' });
    K.pbox(ll, W - 0.26, 0.05, 0.10, M.steelDark, 0, 0.50, L / 2 - 0.10, { r: 0.012, b: 0.006, part: 'loadlock' });
    // foreline + isolation valve under the chamber
    K.tube(ll, [[-0.16, 0.88, 0.06], [-0.16, 0.45, 0.10], [-0.16, 0.12, 0.2], [-0.30, 0.08, 0.36]], 0.045, M.steel, { segLen: 0.1, radial: 12, part: 'loadlock' });
    K.pbox(ll, 0.16, 0.14, 0.16, M.aluDark, 0.10, 0.42, 0.16, { r: 0.02, b: 0.008, part: 'loadlock' });
    K.lathe(ll, [[0.001, 0], [0.06, 0], [0.06, 0.03], [0.04, 0.036], [0.04, 0.055], [0.001, 0.055]], 20, M.steel, 0.26, 1.643, -0.04, { part: 'loadlock' });
    K.decal(ll, K.tex('manoGauge'), 0.10, 0.10, 0.26, 1.700, -0.04, { rx: -Math.PI / 2, part: 'loadlock' });

    return ll;
  }

  /* =========================================================
     v28/v29: VTM — machined-aluminium vacuum chamber + big circular
     robot lid (viewport, bolt rings, Mag7 dual end-effector,
     N2 purge manifold, pressure gauge, eyebolts) + gate valves
     + vacuum pedestal / pump-frame.
     v29: 4-PM 모델은 정육각형(6면: 30/90/150/210/270/330°) — PM 4대가 60° 등간격,
     LL 2대는 150°/210° 면에 V자(±30°). 6-PM GX는 v28 다면체 배치 유지.
     ========================================================= */
  function buildVtm(V) {
    const g = new THREE.Group(); g.name = 'VTM';
    const A = LAY.A, vd = LAY.valve, pmR = V.pmR;
    const facets = facetList(V);
    const poly = facetPoly(facets, A);
    const aluMat = vmat('vtmAlu', { color: 0xa6afb7, roughness: 0.5, metalness: 0.92, roughnessMap: K.tex('brushed'), envMapIntensity: 1.1 });
    const aluMat2 = vmat('vtmAlu2', { color: 0x8f99a2, roughness: 0.52, metalness: 0.9, roughnessMap: K.tex('brushed'), envMapIntensity: 1.05 });
    const steelMat = vmat('vtmSteel', { color: 0xc9d0d6, roughness: 0.42, metalness: 0.95, roughnessMap: K.tex('brushed'), envMapIntensity: 1.2 });
    // dark chamber interior: unlit basic material so the cavity reads as a deep black void
    // (lit standard material would wash out to pale grey under the scene lights)
    if (!K._vtmCavity) K._vtmCavity = new THREE.MeshBasicMaterial({ color: 0x0b1117, side: THREE.DoubleSide });
    const cavityMat = K._vtmCavity;
    const glassMat = vmat('vtmGlass', { color: 0x2b4a5c, roughness: 0.30, metalness: 0.0, transparent: true, opacity: 0.22, envMapIntensity: 0.5, side: THREE.DoubleSide });

    /* ---- main vacuum chamber body (y 0.80 .. 1.62) — regular hexagon on 4-PM, v28 polyhedron on 6-PM GX — with the robot well bored through ---- */
    prismMesh(g, poly, 0.80, 1.62, 0.022, aluMat, 'vtm', 0.795).name = 'VTMChamber';
    // bottom & top machined flange slabs (the top slab is a ring — the circular robot well stays open)
    prismMesh(g, facetPoly(facets, A + 0.055), 0.765, 0.83, 0.014, steelMat, 'vtm');
    prismMesh(g, facetPoly(facets, A + 0.055), 1.585, 1.65, 0.014, steelMat, 'vtm', 0.795);
    // perimeter flange bolts (top + bottom)
    facets.forEach(function (ang) {
      const a = ang * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a);
      [-0.30, -0.10, 0.10, 0.30].forEach(function (lx) {
        const lz = A + 0.028;
        const wx = cs * lx + sn * lz, wz = -sn * lx + cs * lz;
        K.bolt(g, wx, 1.652, wz, 0.0125, { axis: 'y', mat: M.steelDark, part: 'vtm' });
        K.bolt(g, wx, 0.762, wz, 0.0125, { axis: 'y', mat: M.steelDark, part: 'vtm' });
      });
    });
    // vertical seam ribs on the body facets
    facets.forEach(function (ang, i) {
      if (Math.abs(ang) < 1 || Math.abs(ang - 180) < 1) return;
      const p = fpt(ang, A + 0.012);
      const s = new THREE.Group(); s.position.set(p[0], 0, p[1]); s.rotation.y = ang * Math.PI / 180; g.add(s);
      K.pbox(s, 0.035, 0.70, 0.03, aluMat2, 0, 1.21, 0.0, { r: 0.01, b: 0.004, part: 'vtm' });
    });
    // back facet (0°) service port cover — only when the VTM actually has a 0° facet (6-PM GX).
    // v29: the 4-PM hexagon has a vertex (not a facet) at 0°, so a cover there would float.
    if (facets.indexOf(0) >= 0) {
      const p0 = fpt(0, A + 0.02);
      const s = new THREE.Group(); s.position.set(p0[0], 0, p0[1]); s.rotation.y = 0; g.add(s);
      K.pbox(s, 0.72, 0.52, 0.04, aluMat2, 0, 1.24, 0, { r: 0.03, b: 0.012, part: 'vtm' });
      [[-0.30, 1.46], [0.30, 1.46], [-0.30, 1.02], [0.30, 1.02]].forEach(function (b) { K.bolt(s, b[0], b[1], 0.022, 0.013, { part: 'vtm' }); });
      K.decal(s, K.tex('vtmPlate'), 0.36, 0.11, 0, 1.32, 0.0215, { part: 'vtm' });
    }
    if (facets.indexOf(180) >= 0) {
      const p1 = fpt(180, A + 0.012);
      K.decal(g, K.tex('vtmPlate'), 0.40, 0.125, p1[0], 1.42, p1[1] - 0.002, { ry: Math.PI, part: 'vtm' });
      K.decal(g, K.tex('warnYellow'), 0.16, 0.062, p1[0] - 0.36, 1.50, p1[1] - 0.002, { ry: Math.PI, part: 'vtm' });
    }
    // v29: nameplate + warning decal — placed flush on the pedestal's flat front (180°) face,
    // below the chamber, on every model (the hexagon has no 180° facet to carry them).
    // The pedestal is a tapered octagon (r 0.90 bottom → 0.84 top, rotated 22.5° so a face looks at 180°).
    (function () {
      const yC = 0.50, pedR = 0.90 - 0.06 * (yC - 0.10) / 0.70;
      const zFace = pedR * Math.cos(Math.PI / 8);        // octagon front apothem at yC
      const tilt = Math.atan(0.06 / 0.70);                // taper: wider at the bottom
      const f = new THREE.Group(); f.position.set(0, yC, 0); f.rotation.y = Math.PI; g.add(f);
      const pl = new THREE.Group(); pl.position.set(0, 0, zFace + 0.0025); pl.rotation.x = -tilt; f.add(pl);
      K.decal(pl, K.tex('vtmPlate'), 0.38, 0.112, 0, 0.0, 0, { part: 'vtm' });
      K.decal(pl, K.tex('warnYellow'), 0.15, 0.058, 0, -0.102, 0, { part: 'vtm' });
    })();

    /* ---- big circular robot lid (y 1.65 ..) ---- */
    const lidY = 1.648;
    // main annular lid flange (inner opening r 0.80)
    K.lathe(g, [[0.80, 0.0], [1.19, 0.0], [1.19, 0.045], [1.16, 0.08], [0.94, 0.08], [0.88, 0.072], [0.80, 0.045], [0.80, 0.0]],
      64, steelMat, 0, lidY, 0, { part: 'vtm', receive: true });
    // raised viewport retainer ring
    K.lathe(g, [[0.775, 0.062], [0.90, 0.062], [0.90, 0.095], [0.865, 0.118], [0.775, 0.098], [0.775, 0.062]],
      64, aluMat2, 0, lidY, 0, { part: 'vtm' });
    // concentric bolt rings
    for (let i = 0; i < 24; i++) {
      const a = i * Math.PI * 2 / 24 + Math.PI / 24;
      K.bolt(g, Math.cos(a) * 1.075, lidY + 0.082, -Math.sin(a) * 1.075, 0.016, { axis: 'y', mat: M.steelDark, part: 'vtm' });
    }
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI * 2 / 16;
      K.bolt(g, Math.cos(a) * 0.845, lidY + 0.112, -Math.sin(a) * 0.845, 0.011, { axis: 'y', mat: M.steelDark, part: 'vtm' });
    }
    // dark chamber interior (visible through the viewport)
    const cFloor = new THREE.Mesh(new THREE.CircleGeometry(0.80, 48), cavityMat);
    cFloor.rotation.x = -Math.PI / 2; cFloor.position.y = 1.335; cFloor.userData.part = 'vtm'; g.add(cFloor);
    const cWall = new THREE.Mesh(new THREE.CylinderGeometry(0.795, 0.795, 0.42, 48, 1, true), cavityMat);
    cWall.position.y = 1.55; cWall.userData.part = 'vtm'; g.add(cWall);
    // inner liner ring at the cavity bottom
    K.lathe(g, [[0.70, 0], [0.80, 0], [0.80, 0.03], [0.70, 0.045]], 48, M.steelDark, 0, 1.35, 0, { part: 'vtm' });

    /* ---- Mag 7 dual end-effector robot inside (seen under the glass) ---- */
    (function () {
      const rob = new THREE.Group(); rob.name = 'VTMRobot'; g.add(rob);
      const ry = 1.545;
      function part(m, part) { m.userData.part = part || 'vtm'; rob.add(m); return m; }
      // hub / shoulder
      part(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.10, 36), M.steelDark)).position.set(0, ry - 0.03, 0);
      part(new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.22, 0.12, 36), M.steel)).position.set(0, ry + 0.07, 0);
      part(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.05, 30), M.alu)).position.set(0, ry + 0.155, 0);
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; K.bolt(rob, Math.cos(a) * 0.17, ry + 0.185, Math.sin(a) * 0.17, 0.012, { axis: 'y', mat: M.steelDark, part: 'vtm' }); }
      // link helper: box along +Z rotated by angDeg, from r0 to r1 (polar from hub center, absolute angle)
      function link(angDeg, r0, r1, w, h, y, mat) {
        const a = angDeg * Math.PI / 180, rm = (r0 + r1) / 2, len = (r1 - r0);
        const m = new THREE.Mesh(K.bevelBox(w, h, len, { r: 0.015, b: 0.008 }), mat);
        m.position.set(Math.sin(a) * rm, y, Math.cos(a) * rm); m.rotation.y = a; m.castShadow = false;
        m.userData.part = 'vtm'; rob.add(m); return m;
      }
      function joint(angDeg, r, y, rad, mat) {
        const a = angDeg * Math.PI / 180;
        const m = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, 0.075, 20), mat);
        m.position.set(Math.sin(a) * r, y, Math.cos(a) * r); m.userData.part = 'vtm'; rob.add(m); return m;
      }
      // Arm A — extended toward the load locks (front)
      const robMat = vmat('robArm', { color: 0xd6dde3, roughness: 0.34, metalness: 0.85, envMapIntensity: 1.3, emissive: 0x1b2228 });
      const robMat2 = vmat('robArm2', { color: 0xb9c3cb, roughness: 0.38, metalness: 0.85, envMapIntensity: 1.2, emissive: 0x151b20 });
      const robJoint = vmat('robJoint', { color: 0x6f7a84, roughness: 0.4, metalness: 0.85, envMapIntensity: 1.0, emissive: 0x0c1014 });
      const robBlade = vmat('robBlade', { color: 0xe9edf0, roughness: 0.4, metalness: 0.25, envMapIntensity: 0.9, emissive: 0x262b30 });
      const A0 = 180 - 14, A1 = 180 - 22;
      link(A0, 0.14, 0.42, 0.115, 0.055, ry + 0.02, robMat);
      joint(A1, 0.42, ry + 0.035, 0.066, robJoint);
      link(A1, 0.42, 0.68, 0.095, 0.05, ry + 0.045, robMat2);
      joint(A1, 0.68, ry + 0.055, 0.056, robMat);
      // dual-finger end-effector + wafer
      const blA = new THREE.Group(); blA.position.set(Math.sin(A1 * Math.PI / 180) * 0.70, ry + 0.062, Math.cos(A1 * Math.PI / 180) * 0.70); blA.rotation.y = A1 * Math.PI / 180; rob.add(blA);
      [-1, 1].forEach(function (s) {
        const fg = new THREE.Mesh(K.bevelBox(0.085, 0.022, 0.30, { r: 0.012, b: 0.006 }), robBlade);
        fg.position.set(s * 0.085, 0, 0.09); fg.castShadow = false; fg.userData.part = 'vtm'; blA.add(fg);
      });
      const wf = new THREE.Mesh(new THREE.CylinderGeometry(0.147, 0.147, 0.008, 40), vmat('robWafer', { color: 0x9fb2c4, roughness: 0.22, metalness: 0.8, envMapIntensity: 1.3, emissive: 0x1a2530 }));
      wf.position.set(0, 0.022, 0.10); wf.castShadow = false; wf.userData.part = 'vtm'; blA.add(wf);
      // Arm B — folded toward the +X chambers
      const B0 = 96, B1 = 38;
      link(B0, 0.14, 0.44, 0.115, 0.055, ry + 0.10, robMat);
      joint(B1, 0.44, ry + 0.115, 0.066, robJoint);
      link(B1, 0.44, 0.64, 0.095, 0.05, ry + 0.125, robMat2);
      joint(B1, 0.64, ry + 0.135, 0.056, robMat);
      const blB = new THREE.Group(); blB.position.set(Math.sin(B1 * Math.PI / 180) * 0.66, ry + 0.142, Math.cos(B1 * Math.PI / 180) * 0.66); blB.rotation.y = B1 * Math.PI / 180; rob.add(blB);
      [-1, 1].forEach(function (s) {
        const fg = new THREE.Mesh(K.bevelBox(0.085, 0.022, 0.28, { r: 0.012, b: 0.006 }), robBlade);
        fg.position.set(s * 0.085, 0, 0.08); fg.castShadow = false; fg.userData.part = 'vtm'; blB.add(fg);
      });
      // centre post / drive shaft under the hub
      part(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.20, 16), M.steelDark)).position.set(0, ry - 0.16, 0);
    })();

    // viewport glass (large transparent acrylic)
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.795, 48), glassMat);
    glass.rotation.x = -Math.PI / 2; glass.position.y = lidY + 0.094; glass.renderOrder = 2; glass.userData.part = 'vtm'; g.add(glass);

    /* ---- N2 purge manifold + stainless tube arc on the lid ---- */
    (function () {
      const mf = new THREE.Group(); mf.position.set(0.80, lidY + 0.086, 0.80); mf.rotation.y = -Math.PI / 4; g.add(mf);
      K.pbox(mf, 0.42, 0.085, 0.15, M.steelDark, 0, 0.02, 0, { r: 0.02, b: 0.01, part: 'vtm' });
      [-0.14, 0, 0.14].forEach(function (dx) {
        K.cyl(mf, 0.024, 0.024, 0.09, M.steel, dx, 0.095, 0, { seg: 14, part: 'vtm' });
        K.bolt(mf, dx, 0.145, 0, 0.015, { axis: 'y', mat: M.steelDark, part: 'vtm' });
      });
      K.decal(mf, K.dynText('N2 PURGE', { w: 384, h: 96, bg: '#2b3035', color: '#e8ecef', size: 46, weight: '800', border: '#aeb4b9', borderW: 4 }), 0.30, 0.075, 0, 0.064, 0.0, { rx: -Math.PI / 2, part: 'vtm' });
      // stainless tube arc hugging the flange edge
      const pts = [];
      for (let k = 0; k <= 10; k++) {
        const a = (18 + k * 5.4) * Math.PI / 180, r = 1.245;
        pts.push([Math.sin(a) * r, lidY + 0.105, Math.cos(a) * r]);
      }
      K.tube(g, pts, 0.026, M.steel, { segLen: 0.1, radial: 12, part: 'vtm' });
      const pts2 = [];
      for (let k = 0; k <= 8; k++) {
        const a = (52 + k * 4.6) * Math.PI / 180, r = 1.285;
        pts2.push([Math.sin(a) * r, lidY + 0.06, Math.cos(a) * r]);
      }
      K.tube(g, pts2, 0.02, M.steelDark, { segLen: 0.1, radial: 10, part: 'vtm' });
      K.tube(g, [[Math.sin(1.05) * 1.245, lidY + 0.105, Math.cos(1.05) * 1.245], [0.95, lidY + 0.16, 0.86], [0.88, lidY + 0.12, 0.82]], 0.026, M.steel, { segLen: 0.08, radial: 12, part: 'vtm' });
    })();

    /* ---- pressure gauge (round dial on the lid) ---- */
    (function () {
      const p = fpt(236, 1.03);
      K.tube(g, [[p[0], lidY + 0.03, p[1]], [p[0], lidY + 0.13, p[1]]], 0.035, M.steel, { segLen: 0.1, radial: 12, part: 'vtm' });
      K.cyl(g, 0.05, 0.05, 0.03, M.steelDark, p[0], lidY + 0.045, p[1], { seg: 16, part: 'vtm' });
      K.cyl(g, 0.085, 0.085, 0.045, M.steelDark, p[0], lidY + 0.165, p[1], { seg: 24, part: 'vtm' });
      K.decal(g, K.tex('manoGauge'), 0.155, 0.155, p[0], lidY + 0.190, p[1], { rx: -Math.PI / 2, part: 'vtm' });
      // secondary small gauge near back-left
      const q = fpt(124, 1.02);
      K.tube(g, [[q[0], lidY + 0.03, q[1]], [q[0], lidY + 0.10, q[1]]], 0.028, M.steel, { segLen: 0.1, radial: 12, part: 'vtm' });
      K.cyl(g, 0.065, 0.065, 0.04, M.steelDark, q[0], lidY + 0.13, q[1], { seg: 22, part: 'vtm' });
      K.decal(g, K.tex('manoGauge'), 0.115, 0.115, q[0], lidY + 0.152, q[1], { rx: -Math.PI / 2, part: 'vtm' });
    })();

    /* ---- lifting eyebolts ×4 ---- */
    [28, 152, 208, 332].forEach(function (ang) {
      const p = fpt(ang, 1.12), a = ang * Math.PI / 180;
      K.cyl(g, 0.055, 0.06, 0.06, M.steelDark, p[0], lidY + 0.105, p[1], { seg: 18, part: 'vtm' });
      const t = K.torus(g, 0.062, 0.02, M.steel, p[0], lidY + 0.205, p[1], { seg: 24, tub: 10, part: 'vtm' });
      t.rotation.y = a;
      t.castShadow = true;
    });

    /* ---- gate valves on every PM facet (+ port duct for 6-PM) ---- */
    function gateValve(angDeg, width, ductLen) {
      const a = angDeg * Math.PI / 180;
      const s = new THREE.Group(); s.name = 'GateValve'; s.position.set(Math.sin(a) * A, 0, Math.cos(a) * A); s.rotation.y = a; g.add(s);
      // valve housing protruding from the facet plane (local +Z outward)
      K.pbox(s, width, 0.46, vd + 0.025, aluMat, 0, 1.30, (vd - 0.02) / 2, { r: 0.035, b: 0.014, part: 'vtm' });
      // top cap plate + bolts
      K.pbox(s, width - 0.08, 0.055, vd + 0.02, M.steelDark, 0, 1.555, (vd - 0.02) / 2, { r: 0.014, b: 0.006, part: 'vtm' });
      [[-width / 2 + 0.085, 1.46], [width / 2 - 0.085, 1.46], [-width / 2 + 0.085, 1.14], [width / 2 - 0.085, 1.14]].forEach(function (b) {
        K.bolt(s, b[0], b[1], vd + 0.0035, 0.013, { part: 'vtm' });
      });
      // pneumatic actuator sitting on top of the valve housing (visible from Top view)
      K.pbox(s, 0.17, 0.13, 0.14, M.steelDark, -0.06, 1.645, 0.02, { r: 0.022, b: 0.009, part: 'vtm' });
      K.cyl(s, 0.05, 0.05, 0.26, M.aluDark, -0.06, 1.645, 0.15, { seg: 18, rx: Math.PI / 2, part: 'vtm' });
      K.cyl(s, 0.062, 0.062, 0.04, M.steel, -0.06, 1.645, 0.29, { seg: 18, rx: Math.PI / 2, part: 'vtm' });
      K.tube(s, [[0.12, 1.60, 0.02], [0.17, 1.60, -0.06], [0.20, 1.44, -0.09]], 0.014, M.rubber, { segLen: 0.08, radial: 8, part: 'vtm' });
      // side junction box
      K.pbox(s, 0.12, 0.20, 0.15, M.aluDark, width / 2 - 0.05, 1.28, 0.01, { r: 0.02, b: 0.008, part: 'vtm' });
      // optional port duct (GX: facet+valve → tower rear plane)
      if (ductLen > 0.03) {
        K.pbox(s, width, 0.46, ductLen, aluMat2, 0, 1.30, vd + ductLen / 2, { r: 0.03, b: 0.012, part: 'vtm' });
        K.pbox(s, width + 0.07, 0.50, 0.035, steelMat, 0, 1.30, vd + 0.02, { r: 0.016, b: 0.008, part: 'vtm' });
        K.pbox(s, width + 0.07, 0.50, 0.035, steelMat, 0, 1.30, vd + ductLen - 0.02, { r: 0.016, b: 0.008, part: 'vtm' });
        [[-width / 2 + 0.09, 1.48], [width / 2 - 0.09, 1.48], [-width / 2 + 0.09, 1.12], [width / 2 - 0.09, 1.12]].forEach(function (b) {
          K.bolt(s, b[0], b[1], vd + ductLen + 0.001, 0.012, { part: 'vtm' });
        });
      }
      return s;
    }
    const ductLen = Math.max(0, pmR - 0.50 - (A + vd));
    V.pmAngles.forEach(function (ang) { gateValve(ang, 0.56, ductLen); });
    // load-lock gate valves
    [180 - V.llAngle, 180 + V.llAngle].forEach(function (ang) { gateValve(ang, 0.54, 0); });

    /* ---- lower vacuum pedestal / pump-manifold frame ---- */
    (function () {
      // skid base plate + leveling feet (4-PM hexagon: one foot under each hex corner; GX keeps v28 positions)
      prismMesh(g, facetPoly(facets, 1.02), 0.035, 0.10, 0.012, M.frame, 'vtm');
      const hexSkid = facets.length === 6;
      (hexSkid ? [0, 60, 120, 180, 240, 300] : [45, 135, 225, 315]).forEach(function (ang) {
        const p = fpt(ang, hexSkid ? 1.14 : 1.17);
        K.cyl(g, 0.075, 0.085, 0.05, M.steelDark, p[0], 0.025, p[1], { seg: 16, part: 'vtm' });
      });
      // pedestal column (octagonal, brushed steel)
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.90, 0.70, 8), aluMat2);
      ped.rotation.y = Math.PI / 8; ped.position.y = 0.45; ped.castShadow = true; ped.receiveShadow = true; ped.userData.part = 'vtm'; g.add(ped);
      K.cyl(g, 0.90, 0.92, 0.05, M.steelDark, 0, 0.805, 0, { seg: 8, ry: Math.PI / 8, part: 'vtm' });
      // ribs around the pedestal
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4 + Math.PI / 8;
        K.pbox(g, 0.05, 0.50, 0.10, M.steelDark, Math.sin(a) * 0.86, 0.46, Math.cos(a) * 0.86, { r: 0.012, b: 0.006, ry: a, part: 'vtm' });
      }
      // turbopump (maroon band) + manifold block + foreline on the back-left side
      const tp = fpt(205, 0.98);
      K.cyl(g, 0.19, 0.19, 0.42, M.steelDark, tp[0], 0.40, tp[1], { seg: 22, part: 'vtm' });
      K.cyl(g, 0.20, 0.20, 0.10, M.maroon, tp[0], 0.30, tp[1], { seg: 22, part: 'vtm' });
      K.cyl(g, 0.14, 0.19, 0.10, M.steel, tp[0], 0.66, tp[1], { seg: 22, part: 'vtm' });
      K.tube(g, [[tp[0], 0.19, tp[1]], [tp[0] + 0.05, 0.10, tp[1] + 0.12], [tp[0] + 0.22, 0.07, tp[1] + 0.26], [tp[0] + 0.5, 0.07, tp[1] + 0.32]], 0.05, M.steel, { segLen: 0.1, radial: 12, part: 'vtm' });
      K.pbox(g, 0.22, 0.20, 0.20, M.aluDark, tp[0] + 0.10, 0.30, tp[1] + 0.05, { r: 0.02, b: 0.01, part: 'vtm' });
      // manifold block + gauge on the back-right side
      const mb = fpt(148, 1.00);
      K.pbox(g, 0.44, 0.40, 0.30, aluMat2, mb[0], 0.36, mb[1], { r: 0.03, b: 0.012, ry: Math.atan2(mb[0], mb[1]), part: 'vtm' });
      K.tube(g, [[mb[0], 0.56, mb[1]], [mb[0] - 0.05, 0.70, mb[1] - 0.05], [mb[0] - 0.10, 0.80, mb[1] - 0.10]], 0.04, M.steel, { segLen: 0.1, radial: 12, part: 'vtm' });
      K.cyl(g, 0.065, 0.065, 0.04, M.steelDark, mb[0] - 0.02, 0.63, mb[1] - 0.06, { seg: 18, part: 'vtm' });
      // two floor conduits from the pedestal toward the EFEM/AC rack side
      K.tube(g, [[-0.55, 0.42, -0.72], [-0.58, 0.18, -0.86], [-0.60, 0.07, -1.05], [-0.62, 0.06, -1.30]], 0.035, M.rubber, { segLen: 0.12, radial: 10, part: 'vtm' });
      K.tube(g, [[-0.46, 0.42, -0.78], [-0.48, 0.16, -0.92], [-0.50, 0.07, -1.10], [-0.52, 0.06, -1.34]], 0.026, M.steelDark, { segLen: 0.12, radial: 10, part: 'vtm' });
    })();

    return g;
  }

  /* =========================================================
     v28: EFEM-side AC Rack / control cabinet (도면 좌상단 박스, EFEM 직결)
     Sits flush on the EFEM's operator-left (+X world) side wall,
     spanning the EFEM depth.
     ========================================================= */
  function buildAcRack(V) {
    const g = new THREE.Group(); g.name = 'ACRack';
    const Wef = (V.lp === 4 ? 4.0 : 3.3);
    const paint = M[V.paint] || M.white;
    const w = 0.84, d = V.rackD || 0.88, h = 2.06;
    const x0 = Wef / 2 + 0.012;            // inner face against the EFEM side wall
    const cx = x0 + w / 2, cz = LAY.efemZ + (V.rackZ != null ? V.rackZ : -0.02);
    const front = cz - d / 2;
    const hd = d / 2;

    // plinth
    K.pbox(g, w - 0.06, 0.10, d - 0.06, M.greyPanel, cx, 0.05, cz, { r: 0.012, b: 0.008, part: 'acRack' });
    // cabinet body
    K.pbox(g, w, h - 0.12, d, paint, cx, 0.10 + (h - 0.12) / 2, cz, { r: 0.04, b: 0.018, seg: 2, part: 'acRack' });
    // top cap
    K.pbox(g, w + 0.03, 0.05, d + 0.03, paint, cx, h - 0.02, cz, { r: 0.022, b: 0.012, part: 'acRack' });
    const topY = h + 0.006;
    // top inset console tray (도면 상단 박스 안쪽의 모니터/키보드 트레이)
    K.pbox(g, w - 0.20, 0.025, d - 0.18, M.dark, cx, topY, cz, { r: 0.014, b: 0.008, cast: false, part: 'acRack' });
    // small tilted display
    const mg = new THREE.Group(); mg.position.set(cx - 0.04, topY + 0.065, cz + hd * 0.42); mg.rotation.x = -0.9; g.add(mg);
    K.pbox(mg, 0.42, 0.045, Math.min(0.24, d * 0.32), M.dark, 0, 0, 0, { r: 0.014, b: 0.008, part: 'acRack' });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.38, Math.min(0.20, d * 0.27)), K.M.screen); scr.position.set(0, 0.0235, 0); scr.rotation.x = -Math.PI / 2; mg.add(scr);
    // keyboard strip on the tray
    const keys = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.15), K.labelMat(K.tex('keys'), { opaque: true }));
    keys.rotation.x = -Math.PI / 2; keys.position.set(cx - 0.04, topY + 0.016, cz - hd * 0.12); g.add(keys);
    // top perforated vent grille (rear half)
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.24, Math.min(0.22, d * 0.26)), K.perfMat('perfGrille', 3.5, 1.2));
    bg.rotation.x = -Math.PI / 2; bg.position.set(cx, topY + 0.014, cz - hd * 0.66); g.add(bg);
    K.decal(g, K.dynText('AC RACK', { w: 384, h: 96, bg: '#2b3035', color: '#e8ecef', size: 50, weight: '800', border: '#aeb4b9', borderW: 4 }), 0.28, 0.07, cx + 0.24, topY + 0.016, cz + hd * 0.60, { rx: -Math.PI / 2, part: 'acRack' });

    // ---- front (-Z) face: door, breaker panel, LEDs, vents ----
    K.pbox(g, w - 0.12, 1.30, 0.022, paint, cx, 1.10, front - 0.008, { r: 0.02, b: 0.01, part: 'acRack' });   // door leaf
    K.pbox(g, 0.006, 1.20, 0.008, M.seam, cx - 0.36, 1.10, front - 0.016, { cast: false, part: 'acRack' });
    // handle
    K.handle(g, [cx + 0.30, 1.08, front - 0.02], [cx + 0.30, 1.30, front - 0.02], [0, 0, -1], 0.05, 0.012, M.steel);
    // hinges
    [0.60, 1.60].forEach(function (hy) { K.pbox(g, 0.03, 0.11, 0.04, M.steelDark, cx - 0.42, hy, front - 0.012, { r: 0.008, b: 0.004, part: 'acRack' }); });
    // breaker sub-panel (upper)
    K.pbox(g, 0.60, 0.44, 0.026, M.dark, cx - 0.04, 1.70, front - 0.024, { r: 0.016, b: 0.008, part: 'acRack' });
    for (let i = 0; i < 8; i++) {
      const bx = cx - 0.28 + i * 0.062;
      K.pbox(g, 0.044, 0.13, 0.03, M.whiteCable, bx, 1.70, front - 0.044, { r: 0.006, b: 0.003, part: 'acRack' });
      K.pbox(g, 0.020, 0.045, 0.02, i < 6 ? M.black : M.red, bx, 1.725, front - 0.062, { r: 0.004, b: 0.002, part: 'acRack' });
    }
    K.pbox(g, 0.10, 0.15, 0.035, M.steelDark, cx + 0.25, 1.70, front - 0.048, { r: 0.01, b: 0.005, part: 'acRack' });
    K.pbox(g, 0.035, 0.09, 0.04, M.red, cx + 0.25, 1.70, front - 0.072, { r: 0.008, b: 0.004, part: 'acRack' });
    K.decal(g, K.dynText('AC DIST · CB1–CB8', { w: 512, h: 72, bg: '#dfe2e5', color: '#22262a', size: 40, weight: '800' }), 0.50, 0.07, cx - 0.04, 1.865, front - 0.038, { part: 'acRack' });
    // status LEDs
    [[-0.26, 1.42, M.ledGreen], [-0.20, 1.42, M.ledGreen], [-0.14, 1.42, M.ledAmber]].forEach(function (p) {
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.012, 12).rotateX(Math.PI / 2), p[2]);
      l.position.set(cx + p[0], p[1], front - 0.024); l.userData.part = 'acRack'; g.add(l);
    });
    // warning labels
    K.decal(g, K.tex('warnYellow'), 0.18, 0.07, cx - 0.24, 1.50, front - 0.024, { part: 'acRack' });
    K.decal(g, K.tex('dangerLabelB'), 0.16, 0.072, cx + 0.16, 1.50, front - 0.024, { part: 'acRack' });
    K.decal(g, K.tex('lamLogo'), 0.34, 0.15, cx + 0.14, 0.72, front - 0.024, { part: 'acRack' });
    // lower vent slots
    const vp = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.32), K.perfMat('ventSlit', 2, 1.4));
    vp.rotation.y = Math.PI; vp.position.set(cx - 0.05, 0.48, front - 0.022); g.add(vp);

    // ---- outer (+X) side: louver vents + conduit to EFEM ----
    const sv = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(0.62, d * 0.62), 0.5), K.perfMat('perfGrille', 2.5, 2));
    sv.rotation.y = Math.PI / 2; sv.position.set(cx + w / 2 + 0.004, 1.34, cz); g.add(sv);
    // joint strips bolted to the EFEM side wall
    [0.25, h - 0.25].forEach(function (jy) {
      K.pbox(g, 0.03, 0.07, d - 0.10, M.steelDark, x0 - 0.004, jy, cz, { r: 0.008, b: 0.004, part: 'acRack' });
    });
    // cable conduits from the rack top side into the EFEM wall
    K.tube(g, [[cx + 0.16, topY + 0.02, cz - hd * 0.52], [cx - 0.10, h + 0.08, cz - hd * 0.60], [x0 - 0.06, h + 0.05, cz - hd * 0.60]], 0.03, M.steelDark, { segLen: 0.1, radial: 10, part: 'acRack' });
    K.tube(g, [[cx + 0.08, topY + 0.02, cz - hd * 0.30], [cx - 0.20, h + 0.06, cz - hd * 0.36], [x0 - 0.06, h + 0.03, cz - hd * 0.36]], 0.022, M.rubber, { segLen: 0.1, radial: 10, part: 'acRack' });
    K.pbox(g, 0.10, 0.20, Math.min(0.30, d * 0.34), M.greyPanel, x0 - 0.045, h - 0.12, cz - hd * 0.48, { r: 0.02, b: 0.01, part: 'acRack' });

    return g;
  }

  /* =========================================================
     Floor
     ========================================================= */
  function buildFloor() {
    const g = new THREE.Group(); g.name = 'Floor';
    const tex = K.tex('floorTile').clone(); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(64, 64); tex.needsUpdate = true;
    const rt = K.tex('floorRough').clone(); rt.wrapS = rt.wrapT = THREE.RepeatWrapping; rt.repeat.set(22, 22); rt.needsUpdate = true;
    const mat = new THREE.MeshStandardMaterial({ color: 0xcdd1d5, map: tex, roughnessMap: rt, roughness: 0.85, metalness: 0.05, envMapIntensity: 0.6 });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(38.4, 38.4), mat);
    m.rotation.x = -Math.PI / 2; m.position.y = 0; m.receiveShadow = true; m.name = 'CleanroomFloor';
    g.add(m);
    return g;
  }

  /* =========================================================
     Full cluster build (v28 layout)
     ========================================================= */
  function build(V) {
    const root = new THREE.Group(); root.name = 'Cluster-' + V.id;
    const A = LAY.A, vd = LAY.valve, LLW = LAY.llW, LLL = LAY.llL;
    const llDeg = V.llAngle, llRad = llDeg * Math.PI / 180;
    const R_out = A + vd + LLL;                       // LL outer face radius from VTM center
    const r_ll = A + vd + LLL / 2;                    // LL center radius
    const efemRear = LAY.efemZ + LAY.efemD / 2;       // -1.575
    const vtmZ = efemRear + R_out * Math.cos(llRad);  // VTM center z — LL outer face lands on the EFEM rear plane

    const efem = buildEfem(V); efem.rotation.y = Math.PI; efem.position.set(0, 0, LAY.efemZ); root.add(efem);

    const vtm = buildVtm(V); vtm.position.set(0, 0, vtmZ); root.add(vtm);

    // Load Locks (V-angled, LL-A on +X side / LL-B on −X side)
    const lls = new THREE.Group(); lls.name = 'LoadLocks'; root.add(lls);
    lls.add(buildLoadLock('LL-A', (180 - llDeg) * Math.PI / 180, r_ll, vtmZ));
    lls.add(buildLoadLock('LL-B', (180 + llDeg) * Math.PI / 180, r_ll, vtmZ));

    // EFEM → LL triangular interface gussets (fill the tilt gap at the EFEM rear corners)
    const paint = M[V.paint] || M.white;
    const ducts = new THREE.Group(); ducts.name = 'LLDucts'; ducts.position.set(0, 0, vtmZ); root.add(ducts);
    [180 - llDeg, 180 + llDeg].forEach(function (angDeg) {
      const a = angDeg * Math.PI / 180;
      const Cx = Math.sin(a) * R_out, Cz = Math.cos(a) * R_out;       // z of EFEM rear plane (relative to VTM center)
      const tx = Math.cos(a), tz = -Math.sin(a);                       // tangent
      const F1 = [Cx + tx * LLW / 2, Cz + tz * LLW / 2];
      const F2 = [Cx - tx * LLW / 2, Cz - tz * LLW / 2];
      const Ff = (F1[1] < F2[1]) ? F1 : F2;                            // face corner standing in front of the EFEM rear plane
      const tri = [[Ff[0], Ff[1]], [Cx, Cz], [Ff[0], Cz]];
      prismMesh(ducts, tri, 1.06, 1.50, 0.012, paint, 'efem');
      // small dark slit frame where the duct meets the LL outer slit valve
      const s = new THREE.Group(); s.position.set(Cx, 0, Cz - 0.06); s.rotation.y = angDeg * Math.PI / 180; ducts.add(s);
      K.pbox(s, 0.46, 0.24, 0.05, M.steelDark, 0, 1.30, -0.05, { r: 0.014, b: 0.008, part: 'loadlock' });
    });

    // EFEM-side AC rack (flush on the EFEM +X side wall)
    root.add(buildAcRack(V));

    // PM towers
    const towers = [];
    const pmR = V.pmR;
    V.pmAngles.forEach(function (deg, i) {
      const th = deg * Math.PI / 180;
      const t = global.KiyoCb.build(V);
      t.angle = deg; t.index = i;
      t.group.rotation.y = th;
      t.group.position.set(Math.sin(th) * pmR, 0, vtmZ + Math.cos(th) * pmR);
      root.add(t.group); towers.push(t);
    });
    return { group: root, towers: towers, efem: efem, vtm: vtm, vtmZ: vtmZ, pmR: pmR, llAngle: llDeg };
  }

  global.KiyoCluster = { VERSIONS: VERSIONS, build: build, buildFloor: buildFloor, LAY: LAY };
})(window);
