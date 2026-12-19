/* =====================================================================
   Kiyo 3D Chamber — single-chamber cutaway / exploded view builder
   + per-version part catalogue (inspector) and transfer animation
   ===================================================================== */
(function (global) {
  'use strict';

  const E = global.KiyoEngine;
  const { Geo, mat, hex, clamp, lerp, smooth, DEG } = E;
  const KM = global.KiyoModels;
  const P = KM.P;
  const PARTS = KM.PARTS;
  const Scene = KM.Scene;
  const addN = KM.addN;
  const addLabel = KM.addLabel;

  const Y_WAFER = 1.00;

  /* ================================================================== *
   *  CHAMBER CUTAWAY BUILDER
   * ================================================================== */
  function buildChamber(ver, ctx, M) {
    const sc = new Scene();
    const R = (name, pos, rot) => sc.root(name, pos, rot);
    const accent = ver.accent;
    const isGx = ver.id === 'gx';
    const dual = ver.coil === 'dual';
    const dome = ver.top === 'e' || ver.top === 'f' || isGx;
    const hasEdgeInj = ver.injector !== 'center';
    const hydra = ver.top === 'f' || isGx;
    const hasBoost = ver.top === 'c' || ver.top === 'e' || ver.top === 'f' || isGx;

    const A0 = 190 * DEG, A1 = 440 * DEG;      // back wall arc (250 degrees)
    const F0 = 80 * DEG, F1 = 190 * DEG;       // removable front arc (cutaway opening)

    sc.lines = KM.makeGrid(5, 0.5, 0.002);
    addN(sc, 'floor', null, mat({ spec: 0.12, shin: 20, rim: 0 }), (g) => {
      g.color('#0d1219');
      g.quadN([-10, 0, -10], [10, 0, -10], [10, 0, 10], [-10, 0, 10], 0, 1, 0);
    }, { pick: false });

    const cutVis = (t, o) => { const s = (o && o.state) || {}; return s.cutaway === false; };

    /* ---------- stand / pedestal (not pickable) ---------- */
    addN(sc, 'stand', null, M.metalDark, (g) => {
      g.color(P.darkGrey);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        g.box(0.055, 0.66, 0.055, 0.008).translate(sx * 0.37, 0.33, sz * 0.37);
      }
      g.color(P.steelDark);
      g.box(0.80, 0.04, 0.055, 0.008).translate(0, 0.64, 0.37); g.box(0.80, 0.04, 0.055, 0.008).translate(0, 0.64, -0.37);
      g.box(0.055, 0.04, 0.80, 0.008).translate(0.37, 0.64, 0); g.box(0.055, 0.04, 0.80, 0.008).translate(-0.37, 0.64, 0);
      g.box(0.80, 0.04, 0.055, 0.008).translate(0, 0.08, 0.37); g.box(0.80, 0.04, 0.055, 0.008).translate(0, 0.08, -0.37);
      g.box(0.055, 0.04, 0.80, 0.008).translate(0.37, 0.08, 0); g.box(0.055, 0.04, 0.80, 0.008).translate(-0.37, 0.08, 0);
      g.color(P.graphite); g.box(0.86, 0.035, 0.86, 0.01).translate(0, 0.71, 0);
    }, { pick: false });

    /* ---------- chamber body (arc wall, cut open toward the camera) ---------- */
    addN(sc, 'ch_body_wall', 'chamberBody', M.metal, (g) => {
      g.color(P.alu); g.arcWall(0.42, 0.385, 0.72, 1.16, A0, A1, 44);
    }, { explode: [0.17, 0, -0.17] });
    addN(sc, 'ch_body_wall_front', 'chamberBody', M.metal, (g) => {
      g.color(P.alu); g.arcWall(0.42, 0.385, 0.72, 1.16, F0, F1, 24);
    }, { explode: [0.17, 0, -0.17], visibleFn: cutVis });
    // liner (ACC coated)
    addN(sc, 'ch_liner', 'chamberBody', M.metal, (g) => {
      g.color(P.ceramicAl); g.arcWall(0.384, 0.372, 0.755, 1.145, A0, A1, 44);
    }, { explode: [0.17, 0, -0.17] });
    addN(sc, 'ch_liner_front', 'chamberBody', M.metal, (g) => {
      g.color(P.ceramicAl); g.arcWall(0.384, 0.372, 0.755, 1.145, F0, F1, 24);
    }, { explode: [0.17, 0, -0.17], visibleFn: cutVis });
    addLabel(sc, ctx, 'ch_liner_lbl', 'chamberBody', 'liner_lbl', {
      w: 512, h: 96, bg: '#dde1e5', radius: 6,
      lines: [{ text: isGx ? 'ENHANCED SRC ACC COATED LINER' : 'Y₂O₃ / ACC COATED LINER', font: '700 38px "Barlow Condensed", sans-serif', color: '#232c36' }]
    }, [-0.255, 0.03, 0.255], [0, -45 * DEG, 0], 0.34, 0.064, { explode: [0.17, 0, -0.17] });

    // base plate + exhaust opening
    addN(sc, 'ch_base', 'chamberBody', M.metalDark, (g) => {
      g.color(P.aluDark); g.cyl(0.42, 0.035, 40);
      g.color(P.steelDark); g.annulus(0.44, 0.42, 0.025, 40);
      g.color(P.graphite); g.annulus(0.20, 0.15, 0.012, 28).translate(0, 0.03, 0);
    }, { pos: [0, 0.685, 0], explode: [0, -0.03, 0] });

    // top flange ring + bolts
    addN(sc, 'ch_flange', 'chamberBody', M.metal, (g) => {
      g.color(P.alu); g.annulus(0.445, 0.30, 0.045, 44);
      g.color(P.ceramicAl); g.annulus(0.385, 0.30, 0.02, 40).translate(0, -0.02, 0);
      g.color(P.steelDark);
      for (let k = 0; k < 20; k++) {
        const a = k * Math.PI * 2 / 20 + 0.08;
        g.cyl(0.012, 0.028, 8).translate(Math.cos(a) * 0.415, 0.045, Math.sin(a) * 0.415);
      }
      // clamp blocks
      g.color(P.steelDark);
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 2 + Math.PI / 4;
        g.place([Math.cos(a) * 0.455, 0.02, Math.sin(a) * 0.455], [0, -a, 0], [1, 1, 1]);
        g.box(0.10, 0.05, 0.045, 0.008);
        g.pop();
      }
    }, { pos: [0, 1.16, 0], explode: [0, 0.03, 0] });

    // square outer housing ghost (back panel + corner posts)
    addN(sc, 'ch_housing', 'chamberBody', M.paint, (g) => {
      g.color(P.white); g.box(1.16, 1.22, 0.025, 0.012).translate(0, 1.26, -0.62);
      g.color(P.lightGrey); g.box(1.18, 0.05, 0.06, 0.01).translate(0, 1.86, -0.62);
      g.color(P.steelDark);
      g.box(0.05, 1.22, 0.05, 0.008).translate(-0.56, 1.26, -0.58); g.box(0.05, 1.22, 0.05, 0.008).translate(0.56, 1.26, -0.58);
      g.box(1.12, 0.04, 0.04, 0.008).translate(0, 0.69, -0.58);
      // interior sheet-metal side panel (back-right)
      g.color(P.steelDark); g.box(0.03, 1.10, 0.70, 0.006).translate(0.58, 1.25, -0.30);
      g.color(P.midGrey);
      for (let k = 0; k < 5; k++) g.box(0.008, 0.012, 0.40, 0.002).translate(0.562, 1.62 - k * 0.028, -0.30);
    }, { explode: [0, 0, -0.10] });
    addLabel(sc, ctx, 'ch_housing_lbl', 'chamberBody', 'housing_lbl', {
      w: 512, h: 110, bg: '#e6e9ec', radius: 6,
      lines: [{ text: ver.badge.toUpperCase() + ' · ICP CHAMBER', font: '700 40px "Barlow Condensed", sans-serif', color: '#39434f' }]
    }, [0.0, 1.72, -0.606], [0, 0, 0], 0.52, 0.11, { explode: [0, 0, -0.10] });

    /* ---------- cantilever arm + bias RF feed (part of ESC) ---------- */
    addN(sc, 'ch_cantilever', 'esc', M.metal, (g) => {
      g.color(P.alu); g.box(0.16, 0.06, 0.46, 0.012).translate(0, 0.865, -0.17);
      g.color(P.steelDark); g.box(0.10, 0.12, 0.05, 0.008).translate(0, 0.80, -0.36);
      g.color(P.copper); g.cyl(0.028, 0.24, 16).translate(0, 0.62, 0);
      g.color(P.brass); g.cyl(0.045, 0.025, 16).translate(0, 0.60, 0);
      // edge of cantilever clamp bolts
      g.color(P.steelDark); g.cyl(0.014, 0.02, 8).translate(0.05, 0.895, -0.30); g.cyl(0.014, 0.02, 8).translate(-0.05, 0.895, -0.30);
    }, { explode: [0, -0.11, 0] });

    /* ---------- ESC (ceramic chuck, heater zones, He + bias) ---------- */
    const zones = ver.escZones;
    addN(sc, 'ch_esc', 'esc', M.metal, (g) => {
      // lower electrode body
      g.color(P.aluDark); g.cyl(0.205, 0.065, 40).translate(0, 0.90, 0);
      g.color(P.steelDark); g.cyl(0.215, 0.018, 40).translate(0, 0.902, 0);
      // ceramic surface
      g.color(P.ceramicDark); g.cyl(0.20, 0.034, 40).translate(0, 0.961, 0);
      // radial heater zone rings (colored bands by version)
      const cols = ['#9aa6b2', '#b8a98c', '#8fa3b8', '#c3b4a2', '#9eb0a0', '#b7a2b7', '#a9b8c4', '#c9bca8'];
      const bands = zones <= 1 ? [0.20] : (zones <= 2 ? [0.105, 0.20] : (zones <= 4 ? [0.055, 0.105, 0.155, 0.20] : [0.045, 0.085, 0.125, 0.165, 0.20]));
      let rI = 0.0;
      bands.forEach((rO, i) => {
        g.color(cols[(i + (zones > 4 ? 4 : 0)) % cols.length]);
        g.annulus(rO, rI, 0.006, 36).translate(0, 0.995, 0);
        rI = rO + 0.004;
      });
      // lift-pin holes
      g.color(P.black);
      for (let k = 0; k < 3; k++) {
        const a = k * 120 * DEG + 90 * DEG;
        g.cyl(0.011, 0.004, 10).translate(Math.cos(a) * 0.105, 1.0, Math.sin(a) * 0.105);
      }
      // heater / zone connector plugs under ESC rim (visible when exploded)
      if (zones >= 4) {
        g.color(P.orange);
        for (let k = 0; k < Math.min(zones, 8); k++) {
          const a = k * Math.PI * 2 / Math.min(zones, 8) + 0.3;
          g.cyl(0.014, 0.035, 8).translate(Math.cos(a) * 0.185, 0.86, Math.sin(a) * 0.185);
        }
      }
    }, { explode: [0, -0.11, 0] });
    addLabel(sc, ctx, 'ch_esc_lbl', 'esc', 'esc_lbl_' + ver.id, {
      w: 384, h: 96, lines: [{ text: 'ESC · ' + zones + '-ZONE · ' + (isGx ? 'HYDRA G' : 'HEATER'), font: '700 34px "Barlow Condensed", sans-serif', color: '#e7eef7' }], bg: '#1a2029', radius: 6
    }, [-0.145, 0.03, 0.145], [0, -45 * DEG, 0], 0.24, 0.06, { explode: [0, -0.11, 0] });

    /* ---------- Bias Match (RF Bias Matching Network): GEN -> Bias Match -> ESC ---------- */
    addN(sc, 'ch_biasmatch', 'biasmatch', M.metalDark, (g) => {
      g.color(P.steelDark); g.box(0.28, 0.22, 0.22, 0.015).translate(0, 0, 0);
      g.color(P.aluDark); g.box(0.24, 0.16, 0.014, 0.004).translate(0, 0, 0.112);
      g.color(P.graphite); g.box(0.28, 0.02, 0.23, 0.004).translate(0, -0.12, 0);
      // vacuum variable capacitors ×2
      for (const cx of [-0.065, 0.065]) {
        g.color(P.aluLight); g.cyl(0.040, 0.13, 16).translate(cx, 0.11, 0.02);
        g.color(P.copper); g.annulus(0.045, 0.038, 0.014, 16).translate(cx, 0.20, 0.02);
        g.color(P.brass); g.cyl(0.015, 0.03, 10).translate(cx, 0.25, 0.02);
      }
      // high-current copper strap to the ESC lower electrode bias feed (0, 0.62, 0)
      g.color(P.copper);
      g.box(0.07, 0.05, 0.10, 0.004).translate(0.06, 0.13, -0.02);
      g.tube([[0.10, 0.14, -0.04], [0.22, 0.20, -0.12], [0.32, 0.26, -0.18], [0.36, 0.29, -0.22]], 0.024, 8, false);
      g.color(P.copper); g.box(0.07, 0.05, 0.07, 0.004).translate(0.36, 0.30, -0.22);
      // RF input from the generator side (front-bottom) + LEDs
      g.color(P.rubber); g.tube([[0, -0.03, 0.11], [0, -0.07, 0.20], [0.02, -0.12, 0.28]], 0.020, 8, false);
      g.color(P.steel); g.cyl(0.024, 0.04, 12).translate(0, -0.03, 0.13);
      g.color(P.ledGreen); g.cyl(0.008, 0.008, 8).translate(0.085, 0.055, 0.121);
      g.color(P.ledAmber); g.cyl(0.008, 0.008, 8).translate(0.105, 0.055, 0.121);
    }, { pos: [-0.36, 0.32, 0.22], explode: [-0.24, -0.08, 0.10] });
    addLabel(sc, ctx, 'ch_biasmatch_lbl', 'biasmatch', 'biasmatch_lbl', {
      w: 384, h: 92, bg: '#1a2029', radius: 5,
      lines: [{ text: 'BIAS MATCH · 13.56/400 kHz', font: '700 30px "Barlow Condensed", sans-serif', color: '#e7eef7' }]
    }, [-0.36, 0.325, 0.343], [0, 0, 0], 0.22, 0.05, { explode: [-0.24, -0.08, 0.10] });

    /* ---------- lift pins ×3 ---------- */
    addN(sc, 'ch_liftpins', 'liftPin', M.metal, (g) => {
      for (let k = 0; k < 3; k++) {
        const a = k * 120 * DEG + 90 * DEG;
        const cx = Math.cos(a) * 0.105, cz = Math.sin(a) * 0.105;
        g.color(P.ceramic); g.cyl(0.0095, 0.035, 10).translate(cx, 0.975, cz);
        g.color(P.ceramic); g.cyl(0.012, 0.010, 10).translate(cx, 1.002, cz);
        g.color(P.steel); g.cyl(0.004, 0.05, 6).translate(cx, 0.935, cz);
      }
    }, { explode: [0, -0.07, 0] });

    /* ---------- confinement ring (top) + cover ring + insulator ring (+ Corvus T) ---------- */
    addN(sc, 'ch_focusring', 'confinementRing', M.metal, (g) => {
      g.color(isGx ? '#a8b4c0' : P.silicon); g.annulus(0.243, 0.153, 0.020, 48).translate(0, 0.988, 0);
      g.color(P.quartz); g.annulus(0.275, 0.243, 0.018, 48).translate(0, 0.978, 0);
      g.color(P.ceramic); g.annulus(0.302, 0.275, 0.024, 48).translate(0, 0.955, 0);
      g.color(P.steelDark); g.annulus(0.31, 0.302, 0.01, 48).translate(0, 0.95, 0);
    }, { explode: [0, 0.05, 0] });
    if (isGx) {
      addN(sc, 'ch_corvus', 'corvus', M.metal, (g) => {
        g.color(P.brass);
        for (let k = 0; k < 3; k++) {
          const a = k * 120 * DEG + 30 * DEG;
          const cx = Math.cos(a) * 0.292, cz = Math.sin(a) * 0.292;
          g.place([cx, 0.935, cz], [0, -a, 0], [1, 1, 1]);
          g.box(0.07, 0.05, 0.05, 0.008).translate(0, 0, 0);
          g.color(P.steel); g.cyl(0.014, 0.06, 10).translate(0, 0.02, 0);
          g.color(P.copper); g.cyl(0.008, 0.05, 8).translate(0.02, -0.02, 0);
          g.pop();
          g.color(P.brass);
        }
        g.color(P.orange); g.annulus(0.318, 0.306, 0.012, 40).translate(0, 0.94, 0);
      }, { explode: [0, 0.03, 0] });
    }

    /* ---------- 300 mm wafer ---------- */
    addN(sc, 'ch_wafer', 'wafer', mat({ spec: 0.88, shin: 90, rim: 0.45, rimColor: [0.65, 0.85, 1.0], emissive: [0.06, 0.12, 0.20], glow: 1 }), (g) => {
      g.color(P.wafer); g.cyl(0.150, 0.006, 48).translate(0, 0.998, 0);
      g.color(P.steel); g.annulus(0.153, 0.146, 0.006, 48).translate(0, 0.998, 0);
      // notch
      g.color(P.darkGrey); g.box(0.016, 0.007, 0.016, 0.002).translate(0, 1.001, 0.150);
    }, { explode: [0, 0.085, 0] });

    /* ---------- plasma (toroidal torus + soft shells) ---------- */
    addN(sc, 'ch_plasma_ring', 'plasma', M.plasma, (g) => {
      g.color(P.violet); g.torus(0.205, 0.046, 56, 16).translate(0, 1.065, 0);
    }, { explode: [0, 0.0, 0], pick: false });
    addN(sc, 'ch_plasma_shell', 'plasma', M.plasmaSoft, (g) => {
      g.color(P.violet); g.torus(0.20, 0.080, 56, 16).translate(0, 1.075, 0);
    }, { explode: [0, 0.0, 0], pick: false });
    addN(sc, 'ch_plasma_disc', 'plasma', M.plasmaCore, (g) => {
      g.color(P.violet); g.disc(0.275, 0.0, 44, true);
    }, { pos: [0, 1.045, 0], explode: [0, 0, 0], pick: false });
    addN(sc, 'ch_plasma_cap', 'plasma', M.plasmaSoft, (g) => {
      g.color(P.violet); g.disc(0.265, 0.0, 44, false);
    }, { pos: [0, 1.132, 0], explode: [0, 0, 0], pick: false });

    /* ---------- gas injector (center nozzle + edge ring) ---------- */
    addN(sc, 'ch_injector', 'gasInjector', M.metal, (g) => {
      // center nozzle through window/coil centre hole
      g.color(P.aluLight); g.cyl(0.030, 0.10, 16).translate(0, 1.075, 0);
      g.color(P.alu); g.cyl(0.052, 0.030, 20, 0.030).translate(0, 1.045, 0);   // flared tip (r=0.052 bottom? cone)
      g.color(P.steelDark); g.cyl(0.038, 0.012, 16).translate(0, 1.040, 0);
      // nozzle holes
      g.color(P.black);
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4;
        g.cyl(0.004, 0.004, 6).translate(Math.cos(a) * 0.028, 1.045, Math.sin(a) * 0.028);
      }
      // top stem + feed block
      g.color(P.steel); g.cyl(0.020, 0.16, 14).translate(0, 1.185, 0);
      g.color(P.aluDark); g.box(0.26, 0.07, 0.18, 0.012).translate(0, 1.345, -0.02);
      g.color(P.copper); g.cyl(0.022, 0.06, 12).translate(0, 1.415, -0.02);
    }, { explode: [0, 0.19, 0] });
    if (hasEdgeInj) {
      addN(sc, 'ch_edge_ring', 'gasInjector', M.metal, (g) => {
        g.color(P.alu); g.annulus(0.362, 0.325, 0.036, 44).translate(0, 1.105, 0);
        g.color(P.steelDark);
        for (let k = 0; k < 24; k++) {
          const a = k * Math.PI * 2 / 24;
          g.cyl(0.0065, 0.022, 6).translate(Math.cos(a) * 0.333, 1.084, Math.sin(a) * 0.333);
        }
        g.color(P.steel); g.cyl(0.014, 0.20, 10).translate(0.30, 1.14, 0.12);
      }, { explode: [0, 0.19, 0] });
    }
    if (isGx) {
      // HDC injector / Aegis feed line
      addN(sc, 'ch_hdc', 'gasInjector', M.copper, (g) => {
        g.color(P.copper);
        g.tube([[0.26, 1.30, -0.10], [0.34, 1.38, -0.06], [0.30, 1.40, 0.0], [0.10, 1.375, -0.02]], 0.012, 8, false);
        g.color(P.steel); g.cyl(0.020, 0.03, 10).translate(0.25, 1.285, -0.10);
      }, { explode: [0, 0.19, 0] });
    }

    /* ---------- dielectric window ---------- */
    addN(sc, 'ch_window', 'window', M.window, (g) => {
      g.color('#dcd6c6'); g.cyl(0.30, 0.036, 44).translate(0, 1.168, 0);
      g.color('#c9c3b2'); g.annulus(0.315, 0.298, 0.045, 44).translate(0, 1.164, 0);
      if (dome) g.color('#e4decf'); g.cyl(0.30, 0.036, 44, 0.22).translate(0, 1.204, 0);
    }, { explode: [0, 0.29, 0] });
    addLabel(sc, ctx, 'ch_window_lbl', 'window', 'window_lbl', {
      w: 420, h: 96, lines: [{ text: isGx ? 'EPC WINDOW (-385)' : 'Al₂O₃ DIELECTRIC WINDOW', font: '700 34px "Barlow Condensed", sans-serif', color: '#3c2f1c' }], bg: '#e8e2d2', radius: 6
    }, [0.0, 0.05, 0.306], [0, 0, 0], 0.28, 0.064, { explode: [0, 0.29, 0] });

    /* ---------- TCP antenna coil + cross standoffs + 8 feedthroughs ---------- */
    addN(sc, 'ch_coil', 'antenna', M.copper, (g) => {
      const spiral = (r0, r1, turns, y, rad, phase) => {
        const pts = [];
        const n = 80;
        for (let k = 0; k <= n; k++) {
          const t = k / n, a = t * Math.PI * 2 * turns + (phase || 0.5), r = r0 + t * (r1 - r0);
          pts.push([Math.cos(a) * r, y, Math.sin(a) * r]);
        }
        g.tube(pts, rad, 8, false);
      };
      if (dual) {
        g.color(P.copperBright); spiral(0.060, 0.138, 1.8, 1.222, 0.0125, 0.4);   // inner coil
        g.color(P.copper); spiral(0.158, 0.265, 2.2, 1.236, 0.0135, 2.4);          // outer coil
        // RF bus bars (inner/outer) to matchbox
        g.color(P.copperBright); g.box(0.026, 0.014, 0.22, 0.004).translate(0.02, 1.262, -0.14);
        g.color(P.copper); g.box(0.026, 0.014, 0.22, 0.004).translate(0.13, 1.268, -0.16);
      } else {
        g.color(P.copperBright); spiral(0.060, 0.265, 2.8, 1.230, 0.0135, 0.4);
        g.color(P.copper); g.box(0.026, 0.014, 0.24, 0.004).translate(0.05, 1.262, -0.15);
      }
      // coil support standoffs (ceramic)
      g.color(P.ceramic);
      for (let k = 0; k < 6; k++) {
        const a = k * Math.PI / 3 + 0.25;
        g.cyl(0.015, 0.045, 10).translate(Math.cos(a) * 0.275, 1.196, Math.sin(a) * 0.275);
      }
    }, { explode: [0, 0.40, 0] });
    // cross-shaped insulating standoffs + upward hub
    addN(sc, 'ch_cross', 'antenna', M.metal, (g) => {
      g.color(P.ceramic);
      g.box(0.58, 0.036, 0.055, 0.01).translate(0, 1.286, 0);
      g.box(0.055, 0.036, 0.58, 0.01).translate(0, 1.292, 0);
      g.color(P.ceramicAl); g.cyl(0.085, 0.05, 20).translate(0, 1.270, 0);
      g.color(P.steelDark); g.cyl(0.032, 0.025, 12).translate(0, 1.318, 0);
      g.color(P.steelDark);
      for (const s of [-1, 1]) {
        g.cyl(0.02, 0.02, 10).translate(s * 0.27, 1.304, 0);
        g.cyl(0.02, 0.02, 10).translate(0, 1.308, s * 0.27);
      }
    }, { explode: [0, 0.40, 0] });
    // 8 vertical RF feedthroughs (rods through flange around the antenna)
    addN(sc, 'ch_feedthroughs', 'antenna', M.metal, (g) => {
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4 + Math.PI / 8;
        const cx = Math.cos(a) * 0.352, cz = Math.sin(a) * 0.352;
        g.color(P.steel); g.cyl(0.012, 0.32, 10).translate(cx, 1.17, cz);
        g.color(P.ceramic); g.cyl(0.024, 0.06, 10).translate(cx, 1.20, cz);
        g.color(P.ceramic); g.cyl(0.024, 0.06, 10).translate(cx, 1.40, cz);
        g.color(P.copper); g.cyl(0.018, 0.03, 10).translate(cx, 1.33, cz);
        g.color(P.steelDark); g.cyl(0.022, 0.018, 10).translate(cx, 1.49, cz);
      }
      // ceramic support posts (4 corners of housing frame)
      g.color(P.ceramicAl);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.cyl(0.026, 0.30, 12).translate(sx * 0.44, 1.20, sz * 0.44);
    }, { explode: [0, 0.40, 0] });

    // TCU / Hydra current divider
    if (hasBoost) {
      addN(sc, 'ch_tcu', 'antenna', M.metal, (g) => {
        g.color(P.aluDark); g.box(0.18, 0.12, 0.12, 0.015).translate(0, 1.30, -0.33);
        g.color(P.copper); g.box(0.03, 0.07, 0.03, 0.006).translate(-0.05, 1.36, -0.30);
        g.box(0.03, 0.07, 0.03, 0.006).translate(0.05, 1.36, -0.30);
        g.color(P.ledCyan); g.cyl(0.009, 0.012, 8).translate(0.06, 1.335, -0.27);
      }, { explode: [0, 0.40, 0] });
      addLabel(sc, ctx, 'ch_tcu_lbl', 'antenna', 'tcu_lbl_' + ver.id, {
        w: 384, h: 90, lines: [{ text: ver.top === 'f' ? 'HYDRA TCU' : (isGx ? 'ARIA TCU' : 'TCU'), font: '700 40px "Barlow Condensed", sans-serif', color: '#e7eef7' }], bg: '#1a2029', radius: 5
      }, [0, 1.30, -0.266], [0, 0, 0], 0.14, 0.04, { explode: [0, 0.40, 0] });
    }

    /* ---------- Hydra micro-zone heater ring (Kiyo F / GX) ---------- */
    if (hydra) {
      addN(sc, 'ch_hydra', 'heaterZones', M.metal, (g) => {
        g.color(P.ceramic); g.annulus(0.302, 0.245, 0.024, 44).translate(0, 1.205, 0);
        // 8 heater connector plugs + harness arcs
        for (let k = 0; k < 8; k++) {
          const a = k * Math.PI / 4;
          const c = Math.cos(a), s = Math.sin(a);
          g.color(P.copper); g.cyl(0.013, 0.045, 10).translate(c * 0.275, 1.232, s * 0.275);
          g.color(k % 2 ? P.orange : P.steelDark);
          g.tube([[c * 0.275, 1.270, s * 0.275], [c * 0.34, 1.40, s * 0.34], [c * 0.40, 1.34, s * 0.46], [c * 0.26, 1.29, s * 0.50]], 0.008, 6, false);
        }
      }, { explode: [0, 0.46, 0] });
    }

    /* ---------- ARIA Presto cooling plenum + heatsink fins (GX) ---------- */
    if (isGx) {
      addN(sc, 'ch_aria', 'aria', M.metal, (g) => {
        // heatsink fins ring around antenna
        g.color(P.aluDark);
        for (let k = 0; k < 16; k++) {
          const a = k * Math.PI / 8;
          g.place([0, 1.40, 0], [0, a, 0], [1, 1, 1]);
          g.box(0.09, 0.12, 0.012, 0.003).translate(0.36, 0, 0);
          g.pop();
        }
        g.color(P.aluDark); g.annulus(0.42, 0.38, 0.022, 44).translate(0, 1.37, 0);
        g.annulus(0.42, 0.38, 0.022, 44).translate(0, 1.47, 0);
        // cooling ducts + two fans
        g.color(P.steelDark);
        g.tube([[-0.42, 1.44, 0.0], [-0.50, 1.52, 0.0], [-0.30, 1.58, -0.20], [0.0, 1.56, -0.28]], 0.03, 8, false);
        g.tube([[0.42, 1.44, 0.0], [0.50, 1.52, 0.0], [0.30, 1.58, -0.20], [0.0, 1.56, -0.28]], 0.03, 8, false);
      }, { explode: [0, 0.66, 0] });
      addN(sc, 'ch_aria_fans', 'aria', M.paint, (g) => {
        for (const sx of [-0.16, 0.16]) {
          g.color(P.darkGrey); g.cyl(0.125, 0.085, 28).translate(sx, 1.50, 0);
          g.color(P.midGrey); g.annulus(0.125, 0.102, 0.022, 28).translate(sx, 1.585, 0);
          g.color(P.aluDark); g.cyl(0.036, 0.02, 14).translate(sx, 1.595, 0);
          g.color(P.graphite);
          for (let b = 0; b < 5; b++) { g.place([sx, 1.60, 0], [0, b * Math.PI * 2 / 5, 0], [1, 1, 1]); g.box(0.085, 0.008, 0.026, 0.002).translate(0.055, 0, 0); g.pop(); }
        }
      }, { explode: [0, 0.66, 0] });
      addLabel(sc, ctx, 'ch_aria_lbl', 'aria', 'aria_lbl', {
        w: 420, h: 96, lines: [{ text: 'ARIA PRESTO · EPC COOLING', font: '700 34px "Barlow Condensed", sans-serif', color: '#e7eef7' }], bg: '#1a2029', radius: 6
      }, [0, 1.56, -0.30], [0, 0, 0], 0.30, 0.068, { explode: [0, 0.66, 0] });
    }

    /* ---------- RF matchbox (open frame showing the vacuum variable capacitors) ---------- */
    const mb = ver.matchSize === 'tall' ? { w: 0.50, h: 0.44, y0: 1.44, y1: 1.88 }
      : (ver.matchSize === 'presto' ? { w: 0.54, h: 0.40, y0: 1.46, y1: 1.86 } : { w: 0.46, h: 0.32, y0: 1.46, y1: 1.78 });
    const mbC = (mb.y0 + mb.y1) / 2, mbH = mb.y1 - mb.y0;
    addN(sc, 'ch_match', 'matchbox', M.metal, (g) => {
      // corner posts + top/bottom plates
      g.color(P.alu);
      g.box(mb.w, 0.03, 0.36, 0.008).translate(0, mbC + mbH / 2, 0);
      g.box(mb.w, 0.025, 0.36, 0.006).translate(0, mbC - mbH / 2, 0);
      g.color(P.aluDark);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.box(0.035, mbH, 0.035, 0.008).translate(sx * (mb.w / 2 - 0.025), mbC, sz * 0.155);
      // back panel + fins
      g.color(P.steel); g.box(mb.w - 0.05, mbH - 0.02, 0.02, 0.006).translate(0, mbC, -0.17);
      g.color(P.aluDark);
      for (let i = 0; i < 6; i++) g.box(mb.w - 0.10, 0.03, 0.05, 0.004).translate(0, mbC - mbH / 2 + 0.05 + i * ((mbH - 0.10) / 5), -0.20);
      // two vacuum variable capacitors
      for (const [cx, tint] of [[-0.10, P.aluLight], [0.07, P.steel]]) {
        g.color(tint); g.cyl(0.048, mbH * 0.56, 20).translate(cx, mbC - mbH * 0.26, 0.02);
        g.color(P.copper); g.annulus(0.054, 0.048, 0.018, 20).translate(cx, mbC - mbH * 0.26 + mbH * 0.40, 0.02);
        g.color(P.steelDark); g.cyl(0.022, 0.06, 12).translate(cx, mbC + mbH * 0.30, 0.02);
        g.color(P.brass); g.cyl(0.016, 0.035, 12).translate(cx, mbC + mbH * 0.42, 0.02);
      }
      // copper strap from caps to coil feed
      g.color(P.copper); g.box(0.09, mbH * 0.52, 0.012, 0.003).translate(-0.02, mbC - mbH * 0.03 - 0.07, 0.075);
      g.box(0.03, 0.14, 0.012, 0.003).translate(-0.045, mbC - mbH / 2 - 0.07, 0.075);
      g.box(0.03, 0.14, 0.012, 0.003).translate(0.035, mbC - mbH / 2 - 0.07, 0.075);
      // front nameplate strip + LEDs
      g.color(P.graphite); g.box(mb.w - 0.10, 0.07, 0.014, 0.004).translate(0, mbC + mbH / 2 - 0.06, 0.178);
      g.color(P.ledGreen); g.cyl(0.011, 0.012, 8).translate(mb.w / 2 - 0.09, mbC + mbH / 2 - 0.06, 0.19);
      g.color(P.ledAmber); g.cyl(0.011, 0.012, 8).translate(mb.w / 2 - 0.12, mbC + mbH / 2 - 0.06, 0.19);
      // RF coax input connector (rear)
      g.color(P.steel); g.cyl(0.032, 0.08, 16).translate(0.12, mbC - mbH * 0.20, -0.21);
      g.color(P.rubber); g.cyl(0.026, 0.10, 12).translate(0.12, mbC - mbH * 0.20, -0.29);
    }, { explode: [0, 0.56, 0] });
    addLabel(sc, ctx, 'ch_match_lbl', 'matchbox', 'matchlbl_' + ver.matchSize + ver.id, {
      w: 384, h: 104, lines: [{ text: ver.matchSize === 'presto' ? 'ARIA PRESTO MATCH' : 'RF MATCH BOX', font: '700 36px "Barlow Condensed", sans-serif', color: '#dfe7f1', size: 0.62 }, { text: '13.56 MHz · 50 Ω · VVC ×2', font: '600 26px "JetBrains Mono", monospace', color: '#7fdcff', size: 0.48 }]
    }, [0, mbC + mbH / 2 - 0.06, 0.187], [0, 0, 0], mb.w - 0.12, 0.055, { explode: [0, 0.56, 0] });

    /* ---------- VAT gate valve (right side, +X) ---------- */
    addN(sc, 'ch_gate', 'gateValve', M.metalDark, (g) => {
      g.color(P.aluDark); g.box(0.18, 0.22, 0.20, 0.02);
      g.color(P.graphite); g.box(0.06, 0.055, 0.30, 0.008);
      g.color(P.steel); g.cyl(0.036, 0.12, 16).translate(0, 0.11, 0);
      g.color(P.ledGreen); g.cyl(0.010, 0.01, 8).translate(-0.07, 0.13, 0.06);
      g.color(P.steelDark); g.box(0.02, 0.26, 0.26, 0.006).translate(0.10, 0, 0);
    }, { pos: [0.50, Y_WAFER, 0.0], explode: [0.32, 0, 0] });
    addLabel(sc, ctx, 'ch_gate_lbl', 'gateValve', 'vatt_lbl', {
      w: 320, h: 96, lines: [{ text: 'VAT® GATE VALVE', font: '700 38px "Barlow Condensed", sans-serif', color: '#e7eef7' }], bg: '#1a2029', radius: 5
    }, [0, 1.005, 0.105], [0, 0, 0], 0.16, 0.05, { pos: [0.50, Y_WAFER, 0.0], explode: [0.32, 0, 0] });

    /* ---------- EPD + gauge / manometer (left side) ---------- */
    addN(sc, 'ch_epd', 'epd', M.metal, (g) => {
      g.color(P.darkGrey); g.box(0.13, 0.13, 0.14, 0.012);
      g.color(P.steelDark); g.box(0.10, 0.10, 0.05, 0.008).translate(0.075, 0, 0);
      g.color(P.ledCyan); g.cyl(0.014, 0.012, 10).translate(0, 0.04, 0.072);
      g.color(P.ledGreen); g.cyl(0.012, 0.012, 10).translate(0.035, 0.04, 0.072);
      // capacitance manometer (gauge) on a short tube
      g.color(P.steel); g.cyl(0.032, 0.14, 14).translate(0, 0.13, 0);
      g.color(P.aluDark); g.box(0.11, 0.09, 0.09, 0.01).translate(0, 0.30, 0);
      g.color(P.steel); g.cyl(0.022, 0.05, 12).translate(0, 0.34, 0);
    }, { pos: [-0.46, 1.08, 0.10], explode: [-0.28, 0.05, 0] });
    addLabel(sc, ctx, 'ch_epd_lbl', 'epd', 'epd_lbl', {
      w: 384, h: 96, lines: [{ text: 'EPD · OES / INTERFEROMETER', font: '700 32px "Barlow Condensed", sans-serif', color: '#e7eef7' }], bg: '#1a2029', radius: 5
    }, [0.0, 0.25, 0.077], [0, 0, 0], 0.20, 0.05, { pos: [-0.46, 1.08, 0.10], explode: [-0.28, 0.05, 0] });

    /* ---------- gas cabinet (MFC ×N + regulator + double containment piping) ---------- */
    const mfcN = ver.gasLines;
    addN(sc, 'ch_gascab', 'gasCabinet', M.metal, (g) => {
      g.color(P.steelDark); g.box(0.24, 0.66, 0.42, 0.02).translate(0, 0.80, 0);
      g.color(P.aluDark); g.box(0.26, 0.03, 0.44, 0.006).translate(0, 0.48, 0);
      g.color(P.darkGrey); g.box(0.20, 0.26, 0.36, 0.012).translate(0, 0.66, 0); // lower plinth
      // MFC blocks (2 columns)
      const rows = Math.ceil(Math.min(mfcN, 12) / 2);
      for (let i = 0; i < Math.min(mfcN, 12); i++) {
        const cx = -0.05 + (i % 2) * 0.10, cy = 0.90 + Math.floor(i / 2) * (0.16 / Math.max(1, rows - 1) * 1.0);
        g.color(P.alu); g.box(0.07, 0.035, 0.07, 0.006).translate(cx, cy, 0.225);
        g.color(P.ledGreen); g.cyl(0.008, 0.008, 8).translate(cx + 0.02, cy + 0.012, 0.262);
        g.color(P.steel); g.cyl(0.012, 0.03, 8).translate(cx - 0.045, cy, 0.225);
      }
      // regulators (2)
      g.color(P.brass); g.cyl(0.028, 0.07, 12).translate(0.10, 1.06, 0.225);
      g.color(P.steel); g.cyl(0.028, 0.07, 12).translate(0.10, 0.98, 0.225);
      g.color(P.darkGrey); g.cyl(0.02, 0.02, 10).translate(0.10, 1.06, 0.27);
      // double containment piping to the injector top block
      g.color('#3ea7b5'); // outer containment jacket (teal, "이중 배관")
      g.tube([[-0.06, 1.13, 0.10], [-0.16, 1.30, 0.08], [-0.10, 1.38, 0.02], [0.02, 1.39, -0.02]], 0.020, 8, false);
      g.tube([[-0.02, 1.13, 0.14], [-0.10, 1.26, 0.12], [-0.02, 1.36, 0.04], [0.06, 1.38, -0.02]], 0.016, 8, false);
      g.color(P.pipeSteel);
      g.tube([[0.06, 1.13, 0.06], [0.14, 1.30, 0.02], [0.16, 1.38, -0.04], [0.10, 1.385, -0.05]], 0.010, 6, false);
      g.tube([[0.10, 1.13, 0.06], [0.22, 1.26, 0.0], [0.30, 1.22, 0.06], [0.34, 1.12, 0.10]], 0.010, 6, false);
    }, { pos: [0.66, 0, -0.12], explode: [0.34, 0, 0] });
    addLabel(sc, ctx, 'ch_gascab_lbl', 'gasCabinet', 'gascab_lbl_' + ver.id, {
      w: 512, h: 100, bg: '#1a2029', radius: 5,
      lines: [{ text: 'GAS CABINET · MFC ×' + mfcN, font: '700 36px "Barlow Condensed", sans-serif', color: '#e7eef7', size: 0.6 }, { text: ver.gas === 'jts2' ? 'JetStream 2 · SHB 16+1' : (ver.gas === 'jets' ? 'JetStream · Horiba' : 'Regulator + Double Containment'), font: '600 24px "JetBrains Mono", monospace', color: '#7fdcff', size: 0.42 }]
    }, [0.66, 1.035, -0.12 + 0.295], [0, 0, 0], 0.22, 0.055, { explode: [0.34, 0, 0] });
    if (isGx) {
      addN(sc, 'ch_aegis', 'aegis', M.paint, (g) => {
        g.color(P.lightGrey); g.box(0.22, 0.20, 0.24, 0.02).translate(0, 0, 0);
        g.color(P.orange); g.box(0.225, 0.025, 0.245, 0.004).translate(0, 0.085, 0);
        g.color(P.steelDark); g.box(0.12, 0.04, 0.012, 0.004).translate(0, 0.0, 0.121);
        g.color(P.ledCyan); g.cyl(0.009, 0.01, 8).translate(0.06, 0.035, 0.125);
        g.color(P.copper); g.tube([[0.0, -0.10, 0.0], [-0.06, -0.20, 0.04], [-0.14, -0.24, 0.10]], 0.012, 6, false);
      }, { pos: [0.66, 1.24, -0.12], explode: [0.34, 0.10, 0] });
      addLabel(sc, ctx, 'ch_aegis_lbl', 'aegis', 'aegis_lbl', { w: 320, h: 84, lines: [{ text: 'AEGIS · BTBAS', font: '700 40px "Barlow Condensed", sans-serif', color: '#232c36' }], bg: '#e6e9ec', radius: 5 },
        [0.66, 1.25, -0.12 + 0.123], [0, 0, 0], 0.16, 0.042, { explode: [0.34, 0.10, 0] });
    }

    /* ---------- control boards rack (back-left) ---------- */
    addN(sc, 'ch_boards', 'controlBoards', M.metalDark, (g) => {
      g.color(P.darkGrey); g.box(0.30, 0.46, 0.06, 0.012).translate(0, 1.26, -0.02);
      g.color(P.steelDark); g.box(0.28, 0.035, 0.07, 0.006).translate(0, 1.50, -0.02);
      // cards
      const cardCols = ['#2f6f5f', '#2f4f7f', '#6f5a2f', '#4f3f7f', '#2f6f5f'];
      for (let i = 0; i < 5; i++) {
        g.color(cardCols[i]); g.box(0.045, 0.34, 0.02, 0.004).translate(-0.11 + i * 0.055, 1.26, 0.02);
        g.color(P.steel); g.box(0.035, 0.04, 0.022, 0.004).translate(-0.11 + i * 0.055, 1.40, 0.02);
      }
      g.color(P.ledGreen); g.cyl(0.008, 0.01, 8).translate(0.11, 1.42, 0.03);
      g.color(P.ledAmber); g.cyl(0.008, 0.01, 8).translate(0.09, 1.42, 0.03);
      g.color(P.pipeSteel); g.tube([[0.0, 1.02, 0.0], [0.04, 0.96, 0.06], [0.02, 0.90, 0.12]], 0.012, 6, false);
    }, { pos: [-0.64, 0, -0.40], rot: [0, 0.6, 0], explode: [-0.24, 0.06, 0] });

    /* ---------- APC pendulum valve ---------- */
    const A_APC = 200 * DEG, B_APC = 430 * DEG;
    addN(sc, 'ch_apc', 'apc', M.metalDark, (g) => {
      g.color(P.aluDark); g.arcWall(0.20, 0.176, 0.59, 0.69, A_APC, B_APC, 36);
      g.color(P.steel); g.annulus(0.215, 0.15, 0.02, 36).translate(0, 0.67, 0);
      g.annulus(0.215, 0.15, 0.02, 36).translate(0, 0.57, 0);
      // pendulum plate tilted inside
      g.place([0, 0.62, 0], [35 * DEG, 0, 0], [1, 1, 1]);
      g.color(P.brass); g.cyl(0.135, 0.014, 32); g.pop();
      g.color(P.steel); g.cyl(0.02, 0.30, 12).translate(0, 0.62, 0);
      // actuator
      g.color(P.darkGrey); g.box(0.13, 0.14, 0.16, 0.015).translate(-0.26, 0.63, 0.0);
      g.color(P.steel); g.cyl(0.02, 0.10, 10);
    }, { explode: [0, -0.25, 0] });
    addLabel(sc, ctx, 'ch_apc_lbl', 'apc', 'apc_lbl', { w: 384, h: 90, lines: [{ text: 'APC · PENDULUM VALVE', font: '700 34px "Barlow Condensed", sans-serif', color: '#e7eef7' }], bg: '#1a2029', radius: 5 },
      [-0.10, 0.66, 0.155], [0, -40 * DEG, 0], 0.20, 0.05, { explode: [0, -0.25, 0] });

    /* ---------- turbo molecular pump (cutaway: rotor discs visible) + Adixen dry pump ---------- */
    addN(sc, 'ch_tmp', 'chamberPump', M.metalDark, (g) => {
      g.color(P.steelDark); g.arcWall(0.135, 0.112, 0.30, 0.58, A_APC, B_APC, 36);
      g.color(P.aluDark); g.annulus(0.155, 0.10, 0.024, 36).translate(0, 0.575, 0);
      g.annulus(0.155, 0.10, 0.02, 36).translate(0, 0.27, 0);
      // rotor: shaft + tilted discs
      g.color(P.steel); g.cyl(0.022, 0.28, 14).translate(0, 0.285, 0);
      for (let k = 0; k < 5; k++) {
        g.place([0, 0.325 + k * 0.048, 0], [18 * DEG, 0, 0], [1, 1, 1]);
        g.color(k % 2 ? P.aluLight : P.alu); g.cyl(0.096, 0.012, 28); g.pop();
      }
      // label
    }, { explode: [0, -0.42, 0] });
    addLabel(sc, ctx, 'ch_tmp_lbl', 'chamberPump', 'tmp_lbl_' + ver.id, {
      w: 400, h: 96, lines: [{ text: isGx ? 'Edwards STP · 2700 L/s' : 'Edwards STP · TMP', font: '700 34px "Barlow Condensed", sans-serif', color: '#e7eef7' }], bg: '#1a2029', radius: 5
    }, [-0.085, 0.455, 0.085], [0, -45 * DEG, 0], 0.20, 0.048, { explode: [0, -0.42, 0] });
    addN(sc, 'ch_adixen', 'chamberPump', M.paint, (g) => {
      // foreline from TMP to dry pump
      g.color(P.pipeSteel);
      g.tube([[-0.10, 0.31, 0.04], [-0.24, 0.22, 0.10], [-0.20, 0.12, 0.16], [-0.06, 0.10, 0.22]], 0.026, 8, false);
      g.place([0.24, 0, -0.10]);
      g.color(P.white2); g.box(0.42, 0.24, 0.34, 0.03).translate(0, 0.12, 0);
      g.color(P.darkGrey); g.box(0.44, 0.03, 0.36, 0.008).translate(0, 0.015, 0);
      g.color(P.midGrey);
      for (let k = 0; k < 5; k++) g.box(0.012, 0.14, 0.24, 0.002).translate(-0.15 + k * 0.03, 0.14, 0.175);
      g.color(P.steelDark); g.cyl(0.055, 0.06, 16).translate(0.0, 0.15, 0.18);
      g.color(P.ledGreen); g.cyl(0.010, 0.01, 8).translate(0.15, 0.20, 0.172);
      g.pop();
    }, { explode: [0, -0.34, 0], part: 'chamberPump' });
    addLabel(sc, ctx, 'ch_adixen_lbl', 'chamberPump', 'adixen_lbl', {
      w: 320, h: 90, lines: [{ text: 'Adixen · DRY PUMP', font: '700 38px "Barlow Condensed", sans-serif', color: '#232c36' }], bg: '#e6e9ec', radius: 5
    }, [0.24, 0.19, -0.10 + 0.175], [0, 0, 0], 0.20, 0.05, { explode: [0, -0.34, 0] });

    /* ---------- particles: ions + radicals + gas flow (plasma ON) ---------- */
    sc.particles = buildChamberParticles(ver);

    /* ---------- view ---------- */
    sc.view = {
      target: [0.0, 1.16, 0.0],
      dist: 3.65,
      yaw: -0.52, pitch: 0.30,
      presets: { front: { yaw: -0.50, pitch: 0.10 }, iso: { yaw: -0.78, pitch: 0.42 }, top: { yaw: 0.0, pitch: 1.28 } }
    };
    sc.partsMode = 'chamber';
    return sc;
  }

  function buildChamberParticles(ver) {
    const st = (o) => (o && o.state) || {};
    const plasmaA = (t, o) => st(o).plasma === undefined ? 1 : st(o).plasma;
    let seed = 20261219;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

    // 1) ions orbiting in the toroidal zone
    const nIon = 170;
    const ionP = new Float32Array(nIon * 3), ionC = new Float32Array(nIon * 3), ionS = new Float32Array(nIon);
    const ionPar = [];
    for (let i = 0; i < nIon; i++) {
      const r0 = 0.13 + rnd() * 0.145;
      ionPar.push({ r: r0, a: rnd() * Math.PI * 2, w: (0.5 + rnd() * 1.6) * (rnd() < 0.5 ? 1 : -1), y: 1.03 + rnd() * 0.075, ph: rnd() * 6.28, rr: rnd() });
      const t = rnd();
      ionC[i * 3] = lerp(0.45, 0.30, t); ionC[i * 3 + 1] = lerp(0.32, 0.75, t); ionC[i * 3 + 2] = 1.0;
      ionS[i] = 2.4 + rnd() * 2.4;
    }
    const ions = {
      count: nIon, pos: ionP, col: ionC, size: ionS, alphaFn: plasmaA,
      update(t) {
        for (let i = 0; i < nIon; i++) {
          const p = ionPar[i];
          const a = p.a + t * p.w;
          const rr = p.r + Math.sin(t * 1.7 + p.ph) * 0.012;
          ionP[i * 3] = Math.cos(a) * rr;
          ionP[i * 3 + 1] = p.y + Math.sin(t * 3.1 + p.ph) * 0.012;
          ionP[i * 3 + 2] = Math.sin(a) * rr;
        }
      }
    };

    // 2) radicals falling from window toward wafer
    const nRad = 80;
    const radP = new Float32Array(nRad * 3), radC = new Float32Array(nRad * 3), radS = new Float32Array(nRad);
    const radPar = [];
    for (let i = 0; i < nRad; i++) {
      radPar.push({ r: 0.02 + Math.sqrt(rnd()) * 0.26, a: rnd() * Math.PI * 2, ph: rnd(), sp: 0.22 + rnd() * 0.22, w: (rnd() - 0.5) * 0.5 });
      radC[i * 3] = 0.55; radC[i * 3 + 1] = 0.78; radC[i * 3 + 2] = 1.0;
      radS[i] = 1.6 + rnd() * 1.8;
    }
    const radicals = {
      count: nRad, pos: radP, col: radC, size: radS, alphaFn: plasmaA,
      update(t) {
        for (let i = 0; i < nRad; i++) {
          const p = radPar[i];
          const f = (t * p.sp + p.ph) % 1;
          const a = p.a + t * p.w * 0.4;
          radP[i * 3] = Math.cos(a) * p.r;
          radP[i * 3 + 1] = lerp(1.15, 1.015, f);
          radP[i * 3 + 2] = Math.sin(a) * p.r;
        }
      }
    };

    // 3) gas flow from center nozzle & edge ring
    const nGas = 70;
    const gasP = new Float32Array(nGas * 3), gasC = new Float32Array(nGas * 3), gasS = new Float32Array(nGas);
    const gasPar = [];
    for (let i = 0; i < nGas; i++) {
      const edge = i % 2 === 0;
      gasPar.push({ edge, a: rnd() * Math.PI * 2, ph: rnd(), sp: 0.55 + rnd() * 0.35, r0: edge ? 0.33 : 0.01, r1: edge ? 0.17 : 0.09 });
      gasC[i * 3] = 0.25; gasC[i * 3 + 1] = 0.92; gasC[i * 3 + 2] = 0.85;
      gasS[i] = 1.5 + rnd() * 1.2;
    }
    const gas = {
      count: nGas, pos: gasP, col: gasC, size: gasS,
      alphaFn: (t, o) => plasmaA(t, o) * 0.8,
      update(t) {
        for (let i = 0; i < nGas; i++) {
          const p = gasPar[i];
          const f = (t * p.sp + p.ph) % 1;
          const rr = lerp(p.r0, p.r1, f);
          const a = p.a + f * 0.7;
          gasP[i * 3] = Math.cos(a) * rr;
          gasP[i * 3 + 1] = lerp(1.075, 1.02, f);
          gasP[i * 3 + 2] = Math.sin(a) * rr;
        }
      }
    };
    return [ions, radicals, gas];
  }

  /* ================================================================== *
   *  PART CATALOGUE per version / view (inspector data)
   * ================================================================== */
  function partInfo(ver, key) {
    const base = PARTS[key];
    if (!base) return null;
    const p = { key, ko: base.ko, en: base.en, role: base.role, specs: base.specs.map((s) => s.slice()), tag: base.tag || '' };
    const isGx = ver.id === 'gx';
    const gen = (KM.runtime && KM.runtime.gen) || 'lvbp';
    const setSpec = (i, v) => { if (p.specs[i]) p.specs[i][1] = v; };
    if (key === 'antenna') {
      if (ver.coil === 'dual') { setSpec(1, '내측+외측 동심 이중 코일 (TCU 비율 제어)'); }
      else { setSpec(1, '평면 단일 나선 코일'); }
      if (ver.top === 'f') { p.ko = 'Antenna (TCP 코일) + Hydra™'; p.en = 'TCP Antenna Coil (Inner/Outer Bus) + Hydra Zone Harness'; p.specs.push(['특징', 'Hydra™ 마이크로존 히터 하네스 8소']); }
      if (isGx) { p.ko = 'Antenna (ARIA Presto TCP)'; p.en = 'ARIA Presto TCP Antenna Coil + Cross Standoffs & 8 Feedthroughs'; p.specs.push(['특징', 'ARIA Presto 소스 · 십자 절연 스탠드오프 · 8 수직 RF 피드스루']); }
      if (ver.top === 'c' || ver.top === 'e') { p.specs.push(['특징', 'TCU(내/외측 코일 전류비) 제어']); }
    }
    if (key === 'matchbox') {
      if (ver.matchSize === 'tall') { p.specs.push(['형태', '고속 펄스 매칭용 대형 매치박스 (1.5×)']); }
      if (ver.matchSize === 'presto') { p.ko = 'RF Power / ARIA Presto Matchbox'; p.specs.push(['형태', 'ARIA Presto 매치 · EPC 윈도우 연동']); }
    }
    if (key === 'esc') {
      setSpec(2, ['단일 존', '2-zone (내/외측)', '4-zone (Center/Mid-In/Mid-Out/Edge)', '4-zone', '4-zone', '8-zone (Hydra G · 마이크로존)'][['kiyo', 'k45', 'c', 'e', 'f', 'gx'].indexOf(ver.id)]);
      if (isGx) p.specs.push(['척', 'Hydra G ESC · Corvus T']);
      if (ver.id === 'kiyo') p.specs[0][1] = '세라믹 (정전척)';
    }
    if (key === 'gasInjector') {
      if (ver.injector === 'hdc') { p.ko = 'HDC Gas Injector (Center / Edge)'; p.specs.push(['GX', 'HDC 인젝터 · Top & Side Gas Feed (JTS2)']); }
      else if (ver.injector === 'center-edge') p.specs.push(['존', 'Center + Edge 2존']);
      else p.specs[0][1] = 'Center 1존';
    }
    if (key === 'gasCabinet') {
      setSpec(1, ver.gas === 'jts2' ? 'Cl₂·HBr·CF₄·O₂·Ar·SF₆·SiCl₄·BCl₃ 등 16+1' : (ver.gas === 'jets' ? 'Cl₂·HBr·CF₄·O₂·Ar·SF₆ 등 ' + ver.gasLines + ' 라인' : 'Cl₂·HBr·CF₄·O₂·Ar 등 ' + ver.gasLines + ' 라인'));
      if (ver.gas === 'jts2') p.specs.push(['가스박스', 'JetStream 2 · SHB 16+1 (EtherCAT)']);
      if (ver.gas === 'jets') p.specs.push(['가스박스', 'JetStream · Hitachi MFC']);
      p.specs.push(['안전', '유독가스 이중 배관 · Regulator']);
    }
    if (key === 'chamberPump') {
      if (isGx) { setSpec(0, 'Edwards STP-iXA3306CV · 2700 L/s (통합)'); }
      else if (ver.id === 'kiyo' || ver.id === 'k45') { setSpec(0, 'Edwards STP 계열 TMP'); }
    }
    if (key === 'chamberBody') {
      if (isGx) p.specs[0][1] = 'Pinnacle ACC Coated + Enhanced SRC ACC Coated Liner';
    }
    if (key === 'confinementRing' && isGx) {
      p.ko = 'Confinement Ring + Corvus T'; p.specs.push(['GX', 'Corvus T (TES 2.5) · 로봇 자동 교체']);
    }
    if (key === 'loadlock' && ver.id === 'gx') p.specs.push(['버퍼', '25-slot Buffer (Lower) + Advanced Aligner']);
    if (key === 'carrier') { p.specs[0][0] = '수량'; p.specs[0][1] = '25매 = 1 Lot (Carrier ×' + ver.lp + ')'; }
    if (key === 'carrier') p.ko = 'Carrier (FOUP) ×' + ver.lp;
    if (key === 'loadport') p.ko = 'Load Port ×' + ver.lp;
    if (key === 'controlPanel') {
      p.specs.push(['버전', ver.badge]);
    }
    if (key === 'efem') {
      p.specs[0][1] = ver.efem === 'n2' ? 'ISO Class 1~3 (FFU + N2 Purge)' : 'ISO Class 1~3 (FFU)';
      if (ver.efem === 'n2') p.specs.push(['전면', '4-wide Front Fascia · N2 Purge']);
    }
    if (key === 'kiyo' && ver.id === 'gx') { p.specs.push(['수량', '6 챔버 (좌2·우2·후2)']); }
    if (key === 'kiyo' && ver.pm === 4) { p.specs.push(['수량', '4 챔버 (좌2·우2)']); }
    if (key === 'rfpp') p.specs[0][1] = '챔버당 1기 (' + ver.rfpp + '기)';
    if (key === 'biasmatch') {
      p.specs[1] = ['주파수', ver.escZones >= 4 || ver.id === 'gx' ? '13.56 MHz (+ 펄스/400 kHz 바이어스)' : (ver.id === 'kiyo' ? '13.56 MHz' : '13.56 MHz / 400 kHz')];
      if (gen === undefined) { /* noop */ }
    }
    if (key === 'biasgen') {
      if (gen === 'hvbp') {
        p.ko = 'Bias Generator · HVBP (고전압)';
        p.en = 'High Voltage Bias Power Generator — HV Chassis (cover removed)';
        p.role = '고전압 바이어스 제너레이터. 흰색 U자 손잡이 하우징은 탈착식 보호 커버이고, 그 안에 더 크고 높은 고전압 절연 섀시(HV 데크) · 상단 냉각 핀 · 바이패스 캐패시터 ×2 · 고압 DIN 커넥터 · 이중 수냉 라인(teal/red)이 들어 있다. 고종횡비(HAR) 3D NAND/DRAM 펄스 바이어스용. 클린룸 커버 OFF 시 내부 본체가 드러난다.';
        p.specs = [['종류', 'HVBP — High Voltage Bias Power'], ['전력 흐름', 'GEN(HVBP) → Bias Match → ESC 하부 전극'], ['하우징', '탈착식 흰색 L자형 컷아웃 커버(0.56×0.44×0.62 m, 양옆 U자 손잡이) → 고전압 절연 섀시'], ['내부 본체', 'HV 절연 데크 · 냉각 핀 스택 · 바이패스 캐패시터 ×2'], ['커넥터', '고압 DIN 커넥터 + 굵은 HV 케이블 (r 34 mm) · 208V 입력 · 브레이커'], ['냉각', '이중 수냉 라인 (teal 공급 / red 리턴) + 커플링'], ['위치', '각 Cb 외곽 정면(VTM 반대 방향) 하부 바닥 레일 · 인출식'], ['용도', 'HAR 3D NAND / DRAM 펄스 바이어스']];
        p.tag = 'RF / Bias · HVBP';
      } else {
        p.ko = 'Bias Generator · LVBP (저전압)';
        p.en = 'Low Voltage Bias Power Generator — Compact Single-Deck Module (cover removed)';
        p.role = '저전압 바이어스 제너레이터. 흰색 U자 손잡이 하우징은 탈착식 보호 커버이고, 그 안에 콤팩트한 단층형 편평 금속 섀시(AE Apex 스타일 Bias RF 모듈)가 들어 있다: 전면 브레이커 · 상태 LED · 208V 입력 · RF DIN 커넥터 · 수냉 피팅과 표준 동축 케이블. 일반 Logic/Conductor 식각용. 클린룸 커버 OFF 시 내부 본체가 드러난다.';
        p.specs = [['종류', 'LVBP — Low Voltage Bias Power'], ['전력 흐름', 'GEN(LVBP) → Bias Match → ESC 하부 전극'], ['하우징', '탈착식 흰색 L자형 컷아웃 커버(0.50×0.38×0.54 m, 양옆 U자 손잡이) → 콤팩트 단층형 금속 모듈'], ['내부 본체', '단층 편평 섀시 · 전면 브레이커 · 상태 LED · LCD · 208V 입력'], ['커넥터', 'RF OUT DIN 커넥터 + 표준 동축 케이블 · 수냉 퀵피팅 2개'], ['위치', '각 Cb 외곽 정면(VTM 반대 방향) 하부 바닥 레일 · 인출식'], ['용도', '일반 Logic / Conductor 식각 바이어스']];
        p.tag = 'RF / Bias · LVBP';
      }
    }
    if (key === 'tower') p.specs[0][1] = ver.tower === 4 ? 'R-O-G-B 4단 ×2 (양쪽 끝)' : 'R-O-G-B 3색 ×1';
    return p;
  }

  const CLUSTER_ORDER = ['carrier', 'loadport', 'efem', 'airCurtain', 'ffu', 'efemRobot', 'aligner', 'loadlock', 'gateValve', 'vtm', 'tmRobot', 'kiyo', 'antenna', 'matchbox', 'controlBoards', 'gasCabinet', 'epd', 'chamberPump', 'apc', 'controlPanel', 'tower', 'rfpp', 'biasmatch', 'biasgen', 'gencover'];
  const CHAMBER_ORDER = ['matchbox', 'antenna', 'window', 'gasInjector', 'plasma', 'wafer', 'confinementRing', 'esc', 'liftPin', 'chamberBody', 'biasmatch', 'gateValve', 'gasCabinet', 'epd', 'apc', 'chamberPump', 'controlBoards'];

  function partsFor(ver, mode) {
    const order = (mode === 'chamber' ? CHAMBER_ORDER : CLUSTER_ORDER).slice();
    const isGx = ver.id === 'gx';
    if (mode === 'cluster') {
      if (ver.gas === 'jets' || ver.gas === 'jts2') order.push('jets');
      if (isGx) order.push('n2efem', 'aria', 'corvus', 'aegis');
      if (ver.pm === 6) order.splice(order.indexOf('kiyo') + 1, 0, 'aria', 'corvus', 'aegis');
    } else {
      if (ver.top === 'f' || isGx) order.splice(order.indexOf('confinementRing'), 0, 'heaterZones');
      if (isGx) order.push('aria', 'corvus', 'aegis');
    }
    const out = [];
    const seen = new Set();
    for (const k of order) {
      if (seen.has(k)) continue;
      if (!PARTS[k]) continue;
      const info = partInfo(ver, k);
      if (!info) continue;
      seen.add(k);
      out.push(info);
    }
    return out;
  }

  /* map: which part keys actually exist as pickable clusters in the scene */
  function activeParts(scene) {
    const set = new Set();
    for (const n of scene.nodes) if (n.part && n.geo) set.add(n.part);
    return set;
  }

  global.KiyoChamber = { buildChamber, partsFor, activeParts, partInfo };
})(window);
