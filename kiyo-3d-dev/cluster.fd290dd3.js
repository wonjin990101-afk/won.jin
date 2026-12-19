/* =====================================================================
   Kiyo 3D — Cluster Tool (EFEM / Load Locks / VTM / PM towers / utilities)
   World frame: Y up, floor y=0, EFEM front faces -Z (world), VTM at z=0.55
   ===================================================================== */
(function (global) {
  'use strict';
  const K = global.KiyoKit;
  const M = K.M;

  const VERSIONS = [
    {
      id: 'kiyo', chip: '2300 Kiyo', sub: '2004–2006 · 65 nm~', name: '2300® Versys® Kiyo®', era: '2004–2006',
      paint: 'ivory', accentMat: 'navy', accentHex: '#2a4a8f', lp: 3, pmAngles: [90, 45, -45, -90], model: '2300', ffu: 'classic', tower: 3, gen: 'lvbp',
      blurb: 'Lam의 1세대 2300 Kiyo. 200/300mm 겸용 브릿지 세대(65nm급)로 대칭형 TCP 챔버와 3 로드포트·4 챔버 구성을 갖춘 초기형.',
      apps: ['STI', 'Poly-Si 게이트', '하드마스크 오픈', 'HK/MG'],
      samsung: '2000년대 후반 DRAM·낸드·로직 라인의 65nm급 도체 식각 초기 투입 세대.',
      sig: ['아이보리 패널 + 네이비 수평 띠', '3-wide EFEM · 클래식 FFU', '4-PM(좌·우·후좌·후우) · 3색 타워램프']
    },
    {
      id: 'k45', chip: 'Versys Kiyo45', sub: '2006–2007 · 45 nm~', name: '2300® Versys® Kiyo45™', era: '2006–2007',
      paint: 'ivory', accentMat: 'navy', accentHex: '#263f7d', lp: 3, pmAngles: [90, 45, -45, -90], model: '2300 e4', ffu: 'classic', tower: 3, gen: 'lvbp',
      blurb: '45nm 대응으로 대칭 배기(Symmetrical Pumping)를 강화한 모델. 200/300mm를 모두 지원한 마지막 세대.',
      apps: ['STI', '게이트', '하드마스크', '메탈 게이트'],
      samsung: '45nm급 DRAM·로직 라인의 대칭 배기 개선형. 200mm 잔존 라인에도 폭넓게 투입.',
      sig: ['아이보리 패널 + 네이비 띠 (e4 메인프레임)', '2-zone ESC · center+edge 인젝터', '4-PM · 3 로드포트']
    },
    {
      id: 'c', chip: 'Kiyo C', sub: '2008~ · 3x nm', name: '2300® Kiyo® C Series', era: '2008~',
      paint: 'light', accentMat: 'teal', accentHex: '#1597a3', lp: 3, pmAngles: [90, 45, -45, -90], model: '2300 e4', ffu: 'classic', tower: 3, gen: 'lvbp',
      blurb: '4세대 Kiyo("C" = Control/CD). 1nm CDU·Radial Tuning을 위해 내외측 TCP 코일 전류비(TCU) 제어와 Center/Edge 듀얼존 가스 분배를 표준화.',
      apps: ['더블 패터닝', 'HK/MG', '하드마스크', 'STI'],
      samsung: '3x nm DRAM 커패시터·게이트 리세스와 낸드 하드마스크 식각의 주력 세대.',
      sig: ['라이트그레이 + 청록(Teal) 스트라이프', '듀얼 코일 · 2-zone ESC', '4-PM · 3 로드포트']
    },
    {
      id: 'e', chip: 'Kiyo E', sub: '2010~ · 32/22 nm', name: '2300® Kiyo® E Series', era: '2010~',
      paint: 'white', accentMat: 'teal', accentHex: '#2aa3c9', lp: 3, pmAngles: [90, 45, -45, -90], model: '2300 e5', ffu: 'classic', tower: 3, gen: 'hvbp',
      blurb: '4세대 "Enhanced". 32/22nm 멀티패터닝(SADP/SAQP) 대응으로 펄스 플라즈마와 고속 매칭 네트워크, 고속 가스 스위칭 직결 인젝터를 도입.',
      apps: ['멀티패터닝', 'FinFET 초기', '게이트', 'STI'],
      samsung: '28/20nm DRAM·낸드 세대의 멀티패터닝 스페이서·게이트 식각에 폭넓게 투입.',
      sig: ['화이트 + 청록 스트라이프 · 2300e5 EFEM', '고속 매처박스 · 아치형 RF 동축 하네스', '4-zone ESC · 돔 윈도우']
    },
    {
      id: 'f', chip: 'Kiyo F', sub: '2014~ · 3D NAND', name: '2300® Kiyo® F Series', era: '2014~',
      paint: 'white', accentMat: 'orange', accentHex: '#e08a2e', lp: 3, pmAngles: [90, 45, -45, -90], model: '2300 e5', ffu: 'classic', tower: 3, gen: 'hvbp',
      blurb: '3D NAND·DRAM 메모리 부흥의 주력기. Hydra™ Uniformity System + MMP(Mixed-Mode Pulsing) + ALE. 3D NAND 스태어케이스·HAR 마스크 오픈, DRAM HAR 게이트 Tool of Record.',
      apps: ['3D NAND 스태어케이스', 'HAR 채널 마스크 오픈', 'DRAM HAR 게이트', '메탈 리세스', 'ALE'],
      samsung: '모든 주요 메모리 업체의 3D NAND 스태어케이스·HAR 마스크 오픈과 DRAM HAR 게이트에 Tool of Record로 대량 투입.',
      sig: ['화이트 + 오렌지 스트라이프 · 2300e5 EFEM', 'Hydra™ 마이크로존 히터 하네스', 'JetStream 가스박스 · 4-zone ESC']
    },
    {
      id: 'gx', chip: 'Kiyo G · GX', sub: '2018~ · 5/7 nm FinFET', name: '2300® Kiyo® GX', era: '2018~2021',
      paint: 'white', accentMat: 'violet', accentHex: '#8a7dff', lp: 4, pmAngles: [45, 90, 135, -45, -90, -135], model: '2300 e6', ffu: 'n2', tower: 4, gen: 'hvbp',
      blurb: '2300e6 6-챔버 고생산성 아키텍처의 최상위 모델. ARIA Presto TCP·EPC 온도제어 윈도우, Hydra G ESC, Corvus T 에지링, Aegis(BTBAS), JetStream 2, 통합 2700 L/s TMP.',
      apps: ['FinFET 핀/게이트', 'SAC', 'DRAM 1a/1b', '3D NAND 고생산성'],
      samsung: '파운드리 5/7/10nm FinFET 핀·더미게이트 식각과 메모리 최신 노드의 고생산성 라인에 투입.',
      sig: ['4-wide N2 Purge EFEM + 로드포트 4기', '6-챔버(좌3·우3) + 넓은 팔각 VTM', 'R-O-G-B 4색 타워램프 ×2 · 2300e6']
    }
  ];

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
    const D = 1.05, z0 = D / 2;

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

    /* --- side vents --- */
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
    // conduits from EFEM back to VTM lid
    K.tube(g, [[-0.55, H + 0.02, -0.30], [-0.5, H + 0.20, -0.9], [-0.3, 2.55, -1.45], [-0.15, 1.80, -1.75]], 0.035, M.steelDark, { segLen: 0.2 });
    K.tube(g, [[0.6, H + 0.02, -0.30], [0.55, H + 0.14, -0.85], [0.35, 2.4, -1.35], [0.2, 1.80, -1.75]], 0.028, M.rubber, { segLen: 0.2 });
    // rear face details (seen in the cluster rear view)
    const bv = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.52), K.perfMat('perfGrille', 5, 3));
    bv.rotation.y = Math.PI; bv.position.set(0.15, H - 0.78, -z0 - 0.005); g.add(bv);
    K.pbox(g, W - 0.5, 0.07, 0.09, M.greyPanel, 0, 1.18, -z0 - 0.045, { r: 0.015, b: 0.008 });
    K.pbox(g, 1.1, 0.55, 0.03, M.light, -W * 0.28, 1.95, -z0 - 0.01, { r: 0.02, b: 0.01 });

    return g;
  }

  /* =========================================================
     Load Locks (2) between EFEM and VTM
     ========================================================= */
  function buildLoadLocks(V) {
    const g = new THREE.Group(); g.name = 'LoadLocks';
    const paint = M[V.paint] || M.white;
    [-0.40, 0.40].forEach(function (x, i) {
      const ll = new THREE.Group(); ll.position.set(x, 0, -1.185); g.add(ll);
      K.pbox(ll, 0.74, 0.52, 0.76, paint, 0, 1.24, 0, { r: 0.04, b: 0.02, part: 'loadlock' });
      K.pbox(ll, 0.76, 0.05, 0.78, M.greyPanel, 0, 1.50, 0, { r: 0.02, b: 0.01 });
      // slit valve blocks front & back
      [-0.39, 0.39].forEach(function (z) {
        K.pbox(ll, 0.36, 0.14, 0.05, M.dark, 0, 1.24, z, { r: 0.012, b: 0.008 });
        K.pbox(ll, 0.07, 0.20, 0.12, M.steelDark, 0.24, 1.24, z, { r: 0.012, b: 0.008 });
        K.cyl(ll, 0.045, 0.045, 0.12, M.aluDark, 0.33, 1.24, z, { seg: 18, rx: 0 });
      });
      // support legs
      [-0.26, 0.26].forEach(function (dx) {
        K.pbox(ll, 0.08, 0.94, 0.56, M.steelDark, dx, 0.50, 0, { r: 0.012, b: 0.008 });
      });
      K.pbox(ll, 0.62, 0.04, 0.62, M.steelDark, 0, 0.02, 0, { r: 0.01, b: 0.006 });
      // gauge + top tube
      K.lathe(ll, [[0.001, 0], [0.05, 0], [0.05, 0.03], [0.03, 0.035], [0.03, 0.06], [0.001, 0.06]], 18, M.steel, 0.22, 1.525, 0.12);
      K.tube(ll, [[-0.2, 1.53, -0.1], [-0.05, 1.72, -0.05], [0.1, 1.55, 0.15]], 0.024, M.steel, { segLen: 0.12 });
      K.decal(ll, K.dynText('LL-' + (i === 0 ? 'A' : 'B'), { w: 256, h: 96, color: '#3a3f45', size: 64, weight: '800' }), 0.16, 0.06, 0, 1.405, -0.385, { ry: Math.PI });
    });
    return g;
  }

  /* =========================================================
     VTM — wide octagonal Vacuum Transfer Module (centered at origin)
     ========================================================= */
  function buildVtm(V) {
    const g = new THREE.Group(); g.name = 'VTM';
    const paint = M[V.paint] || M.white;
    const R = 1.46, rot = Math.PI / 8;
    // main octagonal body
    const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.82, 8, 1, false), paint);
    body.rotation.y = rot; body.position.y = 1.21; body.castShadow = true; body.receiveShadow = true; body.userData.part = 'vtm'; g.add(body);
    // top lid + bottom rim
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.03, R + 0.03, 0.06, 8), M.light);
    lid.rotation.y = rot; lid.position.y = 1.65; lid.castShadow = true; g.add(lid);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.02, R + 0.02, 0.07, 8), M.greyPanel);
    rim.rotation.y = rot; rim.position.y = 0.82; rim.castShadow = true; g.add(rim);
    // pedestal + base
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.88, 0.72, 8), M.dark);
    ped.rotation.y = rot; ped.position.y = 0.44; ped.castShadow = true; g.add(ped);
    K.pbox(g, 1.9, 0.08, 1.9, M.steelDark, 0, 0.04, 0, { r: 0.03, b: 0.015 });
    // lid viewports (2 round windows)
    [-0.36, 0.36].forEach(function (x) {
      K.lathe(g, [[0.135, 0], [0.185, 0], [0.185, 0.035], [0.165, 0.045], [0.135, 0.04]], 32, M.steel, x, 1.68, 0.18);
      K.cyl(g, 0.13, 0.13, 0.02, M.glassDark, x, 1.70, 0.18, { seg: 28, cast: false });
    });
    // top manifold box + pipes
    K.pbox(g, 0.56, 0.16, 0.40, M.greyPanel, 0, 1.76, -0.28, { r: 0.03, b: 0.015 });
    K.decal(g, K.tex('vtmPlate'), 0.34, 0.105, 0, 1.842, -0.28, { rx: -Math.PI / 2 });
    K.tube(g, [[-0.18, 1.84, -0.30], [-0.3, 2.15, -0.35], [-0.55, 2.0, -0.1], [-0.62, 1.68, 0.3]], 0.035, M.steelDark, { segLen: 0.18 });
    K.tube(g, [[0.18, 1.84, -0.30], [0.32, 2.12, -0.32], [0.55, 1.98, -0.05], [0.62, 1.68, 0.3]], 0.03, M.rubber, { segLen: 0.18 });
    // face slit-valve stubs where chambers attach
    V.pmAngles.forEach(function (deg) {
      const th = deg * Math.PI / 180;
      const s = new THREE.Group(); s.position.set(Math.sin(th) * (R * Math.cos(Math.PI / 8) - 0.01), 1.30, Math.cos(th) * (R * Math.cos(Math.PI / 8) - 0.01)); s.rotation.y = th; g.add(s);
      K.pbox(s, 0.42, 0.18, 0.07, M.dark, 0, 0, 0.0, { r: 0.012, b: 0.008 });
      K.pbox(s, 0.12, 0.24, 0.12, M.steelDark, 0.28, 0, 0.0, { r: 0.012, b: 0.008 });
    });
    // front face plate (toward load locks): 2 slit valves
    [-0.40, 0.40].forEach(function (x) {
      K.pbox(g, 0.36, 0.16, 0.06, M.dark, x, 1.24, -R * Math.cos(Math.PI / 8) + 0.01, { r: 0.012, b: 0.008 });
    });
    return g;
  }

  /* =========================================================
     Utilities — slim gas-box & RFPP racks on the outer perimeter
     ========================================================= */
  function buildUtilities(V) {
    const g = new THREE.Group(); g.name = 'Utilities';
    // gas cabinets (rear outer, ±22.5°)
    [-22.5, 22.5].forEach(function (deg, k) {
      const th = deg * Math.PI / 180;
      const r = new THREE.Group();
      r.position.set(Math.sin(th) * 4.55, 0, 0.55 + Math.cos(th) * 4.55);
      r.rotation.y = th + Math.PI; // faces outward (away from VTM)
      g.add(r);
      K.pbox(r, 1.0, 0.72, 0.42, M.light, 0, 1.09, 0, { r: 0.03, b: 0.015 });
      K.pbox(r, 0.98, 0.06, 0.40, M.greyPanel, 0, 0.72, 0, { r: 0.02, b: 0.01 });
      K.pbox(r, 0.90, 0.70, 0.36, M.steelDark, 0, 0.36, 0, { r: 0.02, b: 0.01 });
      [-0.30, 0, 0.30].forEach(function (x) {
        K.lathe(r, [[0.001, 0], [0.105, 0], [0.105, 0.30], [0.075, 0.34], [0.03, 0.36], [0.03, 0.42], [0.001, 0.42]], 20, M.steel, x, 0.16, 0.10);
        K.pbox(r, 0.10, 0.035, 0.012, M.yellow, x, 0.34, 0.222, { r: 0.004, b: 0.003, cast: false });
      });
      const vp = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.3), K.perfMat('perfWhite', 3, 3));
      vp.position.set(-0.22, 1.12, 0.215); r.add(vp);
      K.decal(r, K.tex('warnYellow'), 0.24, 0.095, 0.22, 1.2, 0.215);
      K.decal(r, K.tex('labelStrip'), 0.22, 0.05, 0.22, 1.04, 0.215);
      K.tube(r, [[-0.25, 1.45, -0.05], [-0.25, 1.75, -0.08], [-0.25, 1.95, -0.25], [-0.25, 1.95, -0.52]], 0.032, M.steel, { segLen: 0.2 });
      K.tube(r, [[0.25, 1.45, 0.05], [0.25, 1.72, 0.02], [0.25, 1.90, -0.15], [0.25, 1.90, -0.42]], 0.026, M.steelDark, { segLen: 0.2 });
      // floor cable tray + conduits running inward toward the cluster
      K.pbox(r, 0.26, 0.05, 1.5, M.steelDark, 0, 0.03, 0.96, { r: 0.01, b: 0.008 });
      K.tube(r, [[-0.14, 0.55, -0.16], [-0.14, 0.14, 0.42], [-0.12, 0.085, 1.0], [-0.10, 0.085, 1.70]], 0.024, M.rubber, { segLen: 0.2 });
      K.tube(r, [[0.06, 0.55, -0.16], [0.06, 0.14, 0.42], [0.07, 0.085, 1.0], [0.08, 0.085, 1.70]], 0.02, M.steel, { segLen: 0.2 });
    });
    // RFPP racks (side outer, ±112.5°)
    [112.5, -112.5].forEach(function (deg) {
      const th = deg * Math.PI / 180;
      const r = new THREE.Group();
      r.position.set(Math.sin(th) * 4.15, 0, 0.55 + Math.cos(th) * 4.15);
      r.rotation.y = th + Math.PI;
      g.add(r);
      K.pbox(r, 0.56, 1.5, 0.92, M.light, 0, 0.80, 0, { r: 0.03, b: 0.015 });
      K.pbox(r, 0.58, 0.06, 0.94, M.greyPanel, 0, 1.56, 0, { r: 0.02, b: 0.01 });
      const vp = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.5), K.perfMat('perfGrille', 4, 5));
      vp.position.set(0, 1.16, 0.464); r.add(vp);
      K.decal(r, K.tex('cautionGen'), 0.36, 0.18, 0, 0.52, 0.464);
      K.handle(r, [-0.12, 0.30, 0.462], [-0.12, 0.42, 0.462], [0, 0, 1], 0.04, 0.01, M.steelDark);
      K.decal(r, K.dynText('RFPP', { w: 256, h: 96, color: '#4b5056', size: 68, weight: '800' }), 0.30, 0.11, 0, 1.40, 0.464);
      K.tube(r, [[-0.2, 1.58, 0.05], [-0.2, 1.92, -0.05], [-0.2, 2.02, -0.32], [-0.2, 2.02, -0.58]], 0.03, M.steelDark, { segLen: 0.2 });
      // floor cable tray + conduits inward
      K.pbox(r, 0.24, 0.05, 1.5, M.steelDark, 0, 0.03, 0.94, { r: 0.01, b: 0.008 });
      K.tube(r, [[-0.12, 0.60, -0.2], [-0.12, 0.14, 0.30], [-0.10, 0.085, 0.9], [-0.09, 0.085, 1.68]], 0.024, M.rubber, { segLen: 0.2 });
    });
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
     Full cluster build
     ========================================================= */
  function build(V) {
    const root = new THREE.Group(); root.name = 'Cluster-' + V.id;
    const efem = buildEfem(V); efem.rotation.y = Math.PI; efem.position.set(0, 0, -2.10); root.add(efem);
    root.add(buildLoadLocks(V));
    const vtm = buildVtm(V); vtm.position.set(0, 0, 0.55); root.add(vtm);
    const towers = [];
    V.pmAngles.forEach(function (deg, i) {
      const th = deg * Math.PI / 180;
      const t = global.KiyoCb.build(V);
      t.angle = deg; t.index = i;
      t.group.rotation.y = th;
      t.group.position.set(Math.sin(th) * 2.35, 0, 0.55 + Math.cos(th) * 2.35);
      root.add(t.group); towers.push(t);
    });
    root.add(buildUtilities(V));
    return { group: root, towers: towers, efem: efem, vtm: vtm };
  }

  global.KiyoCluster = { VERSIONS: VERSIONS, build: build, buildFloor: buildFloor };
})(window);
