/* =====================================================================
   Kiyo 3D — Procedural Canvas Texture Library (no external images)
   All labels, grilles, warning stickers, HMI screen, brushed metal etc.
   ===================================================================== */
(function (global) {
  'use strict';
  const T = {};

  function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(canvas, opts) {
    opts = opts || {};
    const t = new THREE.CanvasTexture(canvas);
    t.encoding = opts.linear ? THREE.LinearEncoding : THREE.sRGBEncoding;
    t.anisotropy = 8;
    if (opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(opts.repeat[0], opts.repeat[1]); }
    t.needsUpdate = true;
    return t;
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  function hazardTriangle(ctx, cx, cy, s, fill) {
    // yellow warning triangle with black !
    ctx.save();
    ctx.beginPath(); ctx.moveTo(cx, cy - s * 0.60); ctx.lineTo(cx + s * 0.62, cy + s * 0.48); ctx.lineTo(cx - s * 0.62, cy + s * 0.48); ctx.closePath();
    ctx.fillStyle = fill || '#f5c518'; ctx.fill();
    ctx.lineWidth = Math.max(2, s * 0.09); ctx.strokeStyle = '#111'; ctx.stroke();
    ctx.fillStyle = '#111';
    ctx.fillRect(cx - s * 0.075, cy - s * 0.30, s * 0.15, s * 0.42);
    ctx.beginPath(); ctx.arc(cx, cy + s * 0.28, s * 0.095, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  /* ---------- 1. subtle paint noise (roughness / bump, linear) ---------- */
  T.paintNoise = function () {
    const c = mk(256, 256), x = c.getContext('2d');
    x.fillStyle = '#9a9a9a'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 9000; i++) {
      const v = 130 + ((Math.random() * 46) | 0);
      x.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.18)';
      x.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2.2, 1 + Math.random() * 2.2);
    }
    return tex(c, { linear: true, repeat: [1, 1] });
  };

  /* ---------- 2. brushed aluminium (roughness, linear) ---------- */
  T.brushed = function () {
    const c = mk(512, 512), x = c.getContext('2d');
    x.fillStyle = '#6f6f6f'; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5200; i++) {
      const y = Math.random() * 512, x0 = Math.random() * 512, len = 30 + Math.random() * 380;
      const g = 70 + Math.random() * 110 | 0;
      x.strokeStyle = 'rgba(' + g + ',' + g + ',' + g + ',' + (0.05 + Math.random() * 0.16) + ')';
      x.lineWidth = 0.6 + Math.random() * 1.2;
      x.beginPath(); x.moveTo(x0, y); x.lineTo(x0 + len, y); x.stroke();
    }
    return tex(c, { linear: true, repeat: [1, 1] });
  };

  /* ---------- 3. perforated cleanroom sheet (map + bump) ---------- */
  function perfCanvas(bg, hole, r, step, rim) {
    const c = mk(256, 256), x = c.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, 256, 256);
    const rows = Math.round(256 / step);
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < rows; i++) {
        const cx = (i + (j % 2 ? 0.5 : 0)) * step, cy = j * step * 0.87;
        if (rim) { x.beginPath(); x.arc(cx, cy - r * 0.18, r * 1.12, 0, Math.PI * 2); x.fillStyle = rim; x.fill(); }
        x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fillStyle = hole; x.fill();
        if (cy < r * 1.4) { x.beginPath(); x.arc(cx, cy + 256 * 0.87, r, 0, Math.PI * 2); x.fill(); }
        if (cy > 256 - r * 1.4) { x.beginPath(); x.arc(cx, cy - 256 * 0.87, r, 0, Math.PI * 2); x.fill(); }
      }
    }
    return c;
  }
  T.perfGrille = function () {
    return tex(perfCanvas('#ececea', '#4d535a', 3.5, 14.2, '#f9f9f7'), { repeat: [1, 1] });
  };
  T.perfWhite = function () {
    return tex(perfCanvas('#e9e9e5', '#85898d', 4.6, 19, '#f5f5f2'), { repeat: [1, 1] });
  };
  T.perfBump = function () {
    const c = perfCanvas('#808080', '#303030', 3.5, 14.2, '#c8c8c8');
    return tex(c, { linear: true, repeat: [1, 1] });
  };

  /* ---------- 4. warning / danger labels ---------- */
  T.warnYellow = function () {
    const c = mk(512, 200), x = c.getContext('2d');
    x.fillStyle = '#f4c51d'; x.fillRect(0, 0, 512, 200);
    x.strokeStyle = '#141414'; x.lineWidth = 10; x.strokeRect(5, 5, 502, 190);
    hazardTriangle(x, 92, 100, 108);
    x.fillStyle = '#141414'; x.font = '900 58px Arial, sans-serif'; x.textBaseline = 'middle';
    x.fillText('WARNING', 176, 62);
    x.font = '700 25px Arial, sans-serif';
    x.fillText('Authorized service personnel only.', 176, 110);
    x.font = '600 21px Arial, sans-serif';
    x.fillText('Turn off power before servicing.', 176, 144);
    return tex(c);
  };
  T.warnWhite = function () {
    const c = mk(512, 230), x = c.getContext('2d');
    x.fillStyle = '#f4f4f1'; x.fillRect(0, 0, 512, 230);
    x.strokeStyle = '#1b1b1b'; x.lineWidth = 8; x.strokeRect(4, 4, 504, 222);
    x.fillStyle = '#d13a1e'; x.fillRect(14, 14, 484, 66);
    x.fillStyle = '#fff'; x.font = '900 44px Arial, sans-serif'; x.textBaseline = 'middle';
    x.fillText('▲ WARNING', 30, 50);
    hazardTriangle(x, 78, 156, 92);
    x.fillStyle = '#141414'; x.font = '700 27px Arial, sans-serif';
    x.fillText('Hot surface / pinch point.', 150, 126);
    x.font = '600 22px Arial, sans-serif';
    x.fillText('Allow to cool before handling.', 150, 162);
    x.fillText('Keep guards in place during use.', 150, 194);
    return tex(c);
  };
  T.danger = function () {
    const c = mk(512, 256), x = c.getContext('2d');
    x.fillStyle = '#f5f5f2'; x.fillRect(0, 0, 512, 256);
    x.strokeStyle = '#1b1b1b'; x.lineWidth = 8; x.strokeRect(4, 4, 504, 248);
    x.fillStyle = '#c9241b'; x.fillRect(14, 14, 484, 62);
    x.fillStyle = '#fff'; x.font = '900 42px Arial, sans-serif'; x.textBaseline = 'middle';
    x.fillText('▲ DANGER', 26, 47);
    hazardTriangle(x, 92, 172, 100);
    hazardTriangle(x, 420, 172, 100);
    x.fillStyle = '#141414'; x.font = '700 26px Arial, sans-serif';
    x.fillText('Hazardous voltage', 168, 128);
    x.font = '600 22px Arial, sans-serif';
    x.fillText('Disconnect power', 168, 162);
    x.fillText('before removing cover.', 168, 192);
    return tex(c);
  };
  T.cautionGen = function () {
    const c = mk(512, 256), x = c.getContext('2d');
    x.fillStyle = '#f6f6f3'; x.fillRect(0, 0, 512, 256);
    x.strokeStyle = '#1b1b1b'; x.lineWidth = 8; x.strokeRect(4, 4, 504, 248);
    x.fillStyle = '#eab308'; x.fillRect(14, 14, 484, 58);
    x.fillStyle = '#111'; x.font = '900 40px Arial, sans-serif'; x.textBaseline = 'middle';
    x.fillText('▲ CAUTION', 26, 45);
    hazardTriangle(x, 92, 168, 96);
    x.fillStyle = '#141414'; x.font = '700 26px Arial, sans-serif';
    x.fillText('RF GENERATOR', 168, 126);
    x.font = '600 22px Arial, sans-serif';
    x.fillText('13.56 MHz / 2 kW', 168, 162);
    x.fillText('Do not open while energized.', 168, 194);
    return tex(c);
  };
  T.labelStrip = function (text) {
    text = text || 'SERVICE LABEL';
    const c = mk(512, 120), x = c.getContext('2d');
    x.fillStyle = '#f1e9c8'; x.fillRect(0, 0, 512, 120);
    x.strokeStyle = '#3a3a35'; x.lineWidth = 6; x.strokeRect(3, 3, 506, 114);
    x.fillStyle = '#1c1c1a'; x.font = '700 40px Arial, sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'center';
    x.fillText(text, 256, 62);
    return tex(c);
  };

  /* ---------- 4b. big left-pillar DANGER / RF header sign ---------- */
  T.dangerBig = function () {
    const c = mk(512, 768), x = c.getContext('2d');
    x.fillStyle = '#c9241b'; x.fillRect(0, 0, 512, 170);
    x.strokeStyle = '#141414'; x.lineWidth = 10; x.strokeRect(5, 5, 502, 758);
    x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'center';
    x.font = '900 76px Arial, sans-serif'; x.fillText('▲ DANGER', 256, 62);
    x.font = '800 34px Arial, sans-serif'; x.fillText('HIGH VOLTAGE / RF', 256, 128);
    x.fillStyle = '#f4c51d'; x.fillRect(10, 172, 492, 586);
    x.fillStyle = '#141414'; x.fillRect(24, 186, 464, 54);
    x.fillStyle = '#f4c51d'; x.font = '900 38px Arial, sans-serif'; x.fillText('WARNING', 256, 214);
    hazardTriangle(x, 96, 330, 104);
    x.fillStyle = '#141414'; x.textAlign = 'left'; x.font = '800 27px Arial, sans-serif';
    x.fillText('Electric shock / RF hazard.', 168, 300);
    x.font = '600 21px Arial, sans-serif';
    x.fillText('Turn power OFF and lock out', 168, 338);
    x.fillText('before servicing this panel.', 168, 366);
    for (let i = 0; i < 14; i++) {
      x.fillStyle = i % 5 === 4 ? '#1c1c1a' : 'rgba(20,20,20,0.78)';
      x.fillRect(40, 420 + i * 24, 430 - (i % 4) * 46, 9);
    }
    x.strokeStyle = '#141414'; x.lineWidth = 4; x.strokeRect(36, 408, 440, 300);
    x.fillStyle = '#141414'; x.font = '800 20px Arial, sans-serif';
    x.fillText('PART NO. 660-032596-014   REV C', 44, 736);
    return tex(c);
  };
  /* vertical-slit vent for the lower lift pillar */
  T.ventSlit = function () {
    const c = mk(256, 256), x = c.getContext('2d');
    x.fillStyle = '#e6e7e3'; x.fillRect(0, 0, 256, 256);
    x.fillStyle = '#565b61';
    for (let i = 0; i < 14; i++) {
      x.fillRect(13 + i * 17, 14, 6, 108);
      x.fillRect(13 + i * 17, 134, 6, 108);
    }
    return tex(c);
  };
  /* lift control gauge / mini display */
  T.gaugeFace = function () {
    const c = mk(256, 160), x = c.getContext('2d');
    x.fillStyle = '#2b3036'; x.fillRect(0, 0, 256, 160);
    x.strokeStyle = '#9aa2aa'; x.lineWidth = 5; x.strokeRect(4, 4, 248, 152);
    x.fillStyle = '#dfe4e8'; x.beginPath(); x.arc(60, 80, 40, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#22262a'; x.lineWidth = 3;
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (0.85 + i * 0.16);
      x.beginPath(); x.moveTo(60 + Math.cos(a) * 32, 80 + Math.sin(a) * 32); x.lineTo(60 + Math.cos(a) * 40, 80 + Math.sin(a) * 40); x.stroke();
    }
    x.strokeStyle = '#c9241b'; x.lineWidth = 4; x.beginPath(); x.moveTo(60, 80); x.lineTo(84, 58); x.stroke();
    x.fillStyle = '#2b3036'; x.beginPath(); x.arc(60, 80, 5, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#0c1116'; x.fillRect(118, 30, 120, 44);
    x.fillStyle = '#3ee07f'; x.font = '700 30px monospace'; x.textBaseline = 'middle'; x.fillText('0.62', 128, 54);
    x.fillStyle = '#cfd5da'; x.font = '600 16px Arial, sans-serif'; x.fillText('LIFT POS', 120, 92); x.fillText('READY', 120, 118);
    return tex(c);
  };

  /* ---------- 5. text plates ---------- */
  T.text = function (str, opts) {
    opts = opts || {};
    const w = opts.w || 512, h = opts.h || 128;
    const c = mk(w, h), x = c.getContext('2d');
    if (opts.bg) { x.fillStyle = opts.bg; x.fillRect(0, 0, w, h); }
    if (opts.border) { x.strokeStyle = opts.border; x.lineWidth = opts.borderW || 6; x.strokeRect(3, 3, w - 6, h - 6); }
    x.fillStyle = opts.color || '#333';
    x.font = (opts.weight || '700') + ' ' + (opts.size || Math.round(h * 0.62)) + 'px ' + (opts.font || 'Arial, sans-serif');
    x.textAlign = opts.align || 'center'; x.textBaseline = 'middle';
    const px = opts.align === 'left' ? (opts.pad || 16) : w / 2;
    x.fillText(str, px, h / 2 + (opts.dy || 2));
    return tex(c);
  };

  /* ---------- 6. Lam Research logo ---------- */
  T.lamLogo = function () {
    const c = mk(1024, 448), x = c.getContext('2d');
    // blue sail / triangle mark
    const g = x.createLinearGradient(60, 80, 380, 400);
    g.addColorStop(0, '#2f7fd1'); g.addColorStop(1, '#14509a');
    x.fillStyle = g;
    x.beginPath(); x.moveTo(50, 372); x.lineTo(238, 70); x.lineTo(322, 70); x.lineTo(322, 372); x.closePath(); x.fill();
    x.fillStyle = '#e9eef3';
    x.beginPath(); x.moveTo(108, 344); x.lineTo(238, 122); x.lineTo(270, 122); x.lineTo(270, 344); x.closePath(); x.fill();
    x.fillStyle = g;
    x.beginPath(); x.moveTo(150, 344); x.lineTo(240, 166); x.lineTo(266, 166); x.lineTo(266, 344); x.closePath(); x.fill();
    // wordmark
    x.fillStyle = '#1b5aa6'; x.textBaseline = 'alphabetic'; x.textAlign = 'left';
    x.font = '800 208px Arial, Helvetica, sans-serif';
    x.fillText('Lam', 372, 268);
    x.font = '600 76px Arial, Helvetica, sans-serif';
    const word = 'RESEARCH'; let wx = 380;
    for (let i = 0; i < word.length; i++) { x.fillText(word[i], wx, 372); wx += 58; }
    return tex(c);
  };

  /* ---------- 7. HMI touch screen ---------- */
  T.guiScreen = function (model) {
    const c = mk(640, 460), x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 460);
    g.addColorStop(0, '#0d2a3c'); g.addColorStop(1, '#071a27');
    x.fillStyle = g; x.fillRect(0, 0, 640, 460);
    // title bar
    x.fillStyle = '#0a4a6b'; x.fillRect(0, 0, 640, 52);
    x.fillStyle = '#dff3ff'; x.font = '700 24px Arial, sans-serif'; x.textBaseline = 'middle';
    x.fillText('Lam Kiyo ' + (model || '2300e5') + '  ·  Main', 18, 27);
    x.fillStyle = '#8fe3ff'; x.textAlign = 'right'; x.fillText('14:32:08', 622, 27); x.textAlign = 'left';
    // left status list
    const rows = [['PM1', '#3ee07f', 'READY'], ['PM2', '#3ee07f', 'READY'], ['PM3', '#ffb020', 'VENT'], ['PM4', '#3ee07f', 'IDLE'], ['LL-A', '#3ee07f', 'VAC'], ['TM', '#3ee07f', 'OK']];
    rows.forEach(function (r, i) {
      const y = 76 + i * 44;
      x.fillStyle = 'rgba(255,255,255,0.07)'; rr(x, 14, y, 190, 36, 6); x.fill();
      x.fillStyle = r[1]; x.beginPath(); x.arc(34, y + 18, 8, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#cfe9f7'; x.font = '700 20px Arial, sans-serif'; x.fillText(r[0], 52, y + 19);
      x.fillStyle = '#9cc7dd'; x.font = '600 17px Arial, sans-serif'; x.fillText(r[2], 120, y + 19);
    });
    // center chamber diagram
    x.strokeStyle = '#2c7da3'; x.lineWidth = 3; x.beginPath(); x.arc(400, 216, 96, 0, Math.PI * 2); x.stroke();
    x.fillStyle = 'rgba(60,170,220,0.18)'; x.beginPath(); x.arc(400, 216, 84, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#9fe6ff'; x.beginPath(); x.arc(400, 216, 42, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#083349'; x.font = '700 18px Arial, sans-serif'; x.textAlign = 'center'; x.fillText('WAFER', 400, 217);
    x.fillStyle = '#bfe9ff'; x.font = '600 18px Arial, sans-serif'; x.fillText('13.56 MHz  800 W', 400, 342); x.fillText('4.0 mTorr', 400, 366); x.textAlign = 'left';
    // right bars
    for (let i = 0; i < 5; i++) {
      const bh = 40 + ((i * 53) % 120);
      x.fillStyle = i === 3 ? '#ffb020' : '#2ea7d8';
      x.fillRect(540, 320 - bh, 18, bh);
    }
    // bottom buttons
    const labels = ['RECIPE', 'LOAD', 'PAUSE', 'MENU'];
    labels.forEach(function (l, i) {
      x.fillStyle = i === 2 ? '#b97a12' : '#1d6f95'; rr(x, 16 + i * 154, 396, 140, 48, 8); x.fill();
      x.fillStyle = '#eefaff'; x.font = '700 20px Arial, sans-serif'; x.textAlign = 'center'; x.fillText(l, 86 + i * 154, 421); x.textAlign = 'left';
    });
    return tex(c);
  };

  /* ---------- 8. FOUP sticker ---------- */
  T.foupLabel = function () {
    const c = mk(256, 256), x = c.getContext('2d');
    x.fillStyle = '#f3f3ef'; x.fillRect(0, 0, 256, 256);
    x.strokeStyle = '#2c2c2c'; x.lineWidth = 4; x.strokeRect(2, 2, 252, 252);
    x.fillStyle = '#f0bf18'; x.fillRect(8, 8, 240, 56);
    hazardTriangle(x, 40, 36, 38);
    x.fillStyle = '#111'; x.font = '900 30px Arial, sans-serif'; x.textBaseline = 'middle'; x.fillText('CAUTION', 70, 38);
    x.fillStyle = '#222'; x.font = '700 22px Arial, sans-serif';
    x.fillText('300 mm FOUP', 22, 96); x.fillText('25 SLOT · SEMI E47.1', 22, 130);
    x.font = '600 18px Arial, sans-serif'; x.fillStyle = '#444';
    x.fillText('LOT  A-2305-017', 22, 166); x.fillText('N2 PURGE READY', 22, 194);
    x.fillStyle = '#1d1d1d'; x.fillRect(22, 214, 210, 6); x.fillRect(22, 228, 150, 6);
    return tex(c);
  };

  /* ---------- 9. cleanroom floor tile ---------- */
  T.floorTile = function () {
    const c = mk(512, 512), x = c.getContext('2d');
    x.fillStyle = '#d7dadd'; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) {
      const v = 200 + Math.random() * 30 | 0;
      x.fillStyle = 'rgba(' + v + ',' + (v + 2) + ',' + (v + 4) + ',0.10)';
      x.beginPath(); x.arc(Math.random() * 512, Math.random() * 512, 20 + Math.random() * 70, 0, Math.PI * 2); x.fill();
    }
    x.strokeStyle = 'rgba(120,126,132,0.85)'; x.lineWidth = 6;
    x.strokeRect(3, 3, 506, 506);
    x.strokeStyle = 'rgba(255,255,255,0.5)'; x.lineWidth = 2; x.strokeRect(9, 9, 494, 494);
    return tex(c, { repeat: [1, 1] });
  };

  /* ---------- 10. floor roughness noise ---------- */
  T.floorRough = function () {
    const c = mk(256, 256), x = c.getContext('2d');
    x.fillStyle = '#5c5c5c'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) {
      const v = 60 + Math.random() * 80 | 0;
      x.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.25)';
      x.beginPath(); x.arc(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 14, 0, Math.PI * 2); x.fill();
    }
    return tex(c, { linear: true, repeat: [1, 1] });
  };

  /* ---------- 11. radial glow sprite ---------- */
  T.glow = function () {
    const c = mk(256, 256), x = c.getContext('2d');
    const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
    g.addColorStop(0.7, 'rgba(255,255,255,0.14)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    return tex(c);
  };

  /* ---------- 12. 300mm wafer ---------- */
  T.wafer = function () {
    const c = mk(512, 512), x = c.getContext('2d');
    const g = x.createRadialGradient(256, 256, 20, 256, 256, 256);
    g.addColorStop(0, '#8fa3bb'); g.addColorStop(0.6, '#6d829d'); g.addColorStop(1, '#4d6079');
    x.fillStyle = g; x.fillRect(0, 0, 512, 512);
    x.save(); x.beginPath(); x.arc(256, 256, 250, 0, Math.PI * 2); x.clip();
    x.strokeStyle = 'rgba(210,230,255,0.32)'; x.lineWidth = 2;
    for (let i = 0; i < 11; i++) { x.beginPath(); x.moveTo(6, 6 + i * 46.4); x.lineTo(506, 6 + i * 46.4); x.stroke(); }
    for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(6 + i * 62.5, 6); x.lineTo(6 + i * 62.5, 506); x.stroke(); }
    for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(6 + i * 62.5, 6); x.lineTo(6 + i * 62.5 - 120, 506); x.stroke(); }
    x.restore();
    x.fillStyle = '#c8d6e6'; x.beginPath(); x.moveTo(256, 500); x.lineTo(238, 482); x.lineTo(274, 482); x.closePath(); x.fill();
    return tex(c);
  };

  /* ---------- 13. vent slats ---------- */
  T.vents = function () {
    const c = mk(256, 256), x = c.getContext('2d');
    x.fillStyle = '#e4e5e2'; x.fillRect(0, 0, 256, 256);
    x.strokeStyle = '#3f4449'; x.lineWidth = 8;
    for (let i = 0; i < 13; i++) { x.beginPath(); x.moveTo(18, 22 + i * 17); x.lineTo(238, 22 + i * 17); x.stroke(); }
    return tex(c);
  };

  /* ---------- 14. keyboard keys ---------- */
  T.keys = function () {
    const c = mk(256, 96), x = c.getContext('2d');
    x.fillStyle = '#2b2f34'; x.fillRect(0, 0, 256, 96);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 12; k++) {
      x.fillStyle = '#454b52'; rr(x, 6 + k * 20.6, 8 + r * 21, 17, 17, 3); x.fill();
    }
    return tex(c);
  };

  /* dark perforated vent grille for the GEN bodies (LVBP / HVBP) */
  T.genVent = function () {
    const c = mk(256, 256), x = c.getContext('2d');
    x.fillStyle = '#24272b'; x.fillRect(0, 0, 256, 256);
    x.fillStyle = '#0a0c0d';
    for (let j = 0; j < 13; j++) {
      x.fillRect(10, 14 + j * 19, 236, 9);
    }
    x.fillStyle = 'rgba(120,128,136,0.35)';
    for (let j = 0; j < 13; j++) {
      x.fillRect(10, 24 + j * 19, 236, 2);
    }
    return tex(c, { repeat: [1, 1] });
  };

  /* ---------- 15. GEN panels (v26) ---------- */
  /* Advanced Energy Apex 1513 — connector panel, 1:1 with ae-kiyo-bias-gen-real.jpg:
     charcoal panel, CE + Input, 4-pin 208 V inlet, Apex 1513 logo, 3-pole
     breaker, 208 V / Water Control, small round connector + 3.0 A Max,
     warning triangle, 2 water fittings, User 25-pin D-Sub, CEX In/Out,
     calibration stickers, BIAS RF GEN A45, 6 status LEDs, Host 9-pin D-Sub,
     N-type RF output, ground stud. */
  T.apexFace = function () {
    const W = 1280, H = 512;
    const c = mk(W, H), x = c.getContext('2d');
    const u = function (v) { return v * W; }, t = function (v) { return v * H; };
    const R = function (x0, t0, x1, t1, rad) { rr(x, u(x0), t(t0), (x1 - x0) * W, (t1 - t0) * H, rad || 0); };
    // charcoal anodized panel
    x.fillStyle = '#3a3e42'; x.fillRect(0, 0, W, H);
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(255,255,255,0.11)'); g.addColorStop(0.42, 'rgba(255,255,255,0.02)'); g.addColorStop(1, 'rgba(0,0,0,0.24)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 1500; i++) {
      const v = 50 + Math.random() * 26 | 0;
      x.fillStyle = 'rgba(' + v + ',' + (v + 3) + ',' + (v + 6) + ',0.20)';
      x.fillRect(Math.random() * W, Math.random() * H, 24 + Math.random() * 110, 1 + Math.random() * 2.2);
    }
    // pressed border groove
    x.strokeStyle = 'rgba(16,18,20,0.85)'; x.lineWidth = 6; R(0.012, 0.028, 0.988, 0.972, 18); x.stroke();
    x.strokeStyle = 'rgba(170,178,186,0.18)'; x.lineWidth = 2; R(0.019, 0.044, 0.981, 0.956, 14); x.stroke();
    // black corner screws
    [[0.034, 0.075], [0.966, 0.075], [0.034, 0.925], [0.966, 0.925]].forEach(function (p) {
      x.fillStyle = '#101214'; x.beginPath(); x.arc(u(p[0]), t(p[1]), 21, 0, Math.PI * 2); x.fill();
      x.strokeStyle = '#6d747b'; x.lineWidth = 3; x.beginPath(); x.arc(u(p[0]), t(p[1]), 12, 0, Math.PI * 2); x.stroke();
      x.fillStyle = '#2a2e32'; x.beginPath(); x.arc(u(p[0]), t(p[1]), 5.5, 0, Math.PI * 2); x.fill();
    });
    x.textAlign = 'center'; x.textBaseline = 'middle';
    // CE mark + "Input"
    x.strokeStyle = 'rgba(200,206,212,0.65)'; x.lineWidth = 4; R(0.135, 0.045, 0.197, 0.120, 5); x.stroke();
    x.fillStyle = 'rgba(205,211,217,0.85)'; x.font = '700 30px Arial, sans-serif'; x.fillText('CE', u(0.166), t(0.085));
    x.fillStyle = '#d3d8dc'; x.font = '600 24px Arial, sans-serif'; x.fillText('Input', u(0.166), t(0.165));
    // 4-pin AC inlet seat (3D connector on top)
    x.fillStyle = '#17191b'; R(0.082, 0.285, 0.226, 0.605, 26); x.fill();
    x.fillStyle = '#22262a'; x.beginPath(); x.arc(u(0.154), t(0.44), 94, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#7d858c'; x.lineWidth = 5; x.beginPath(); x.arc(u(0.154), t(0.44), 78, 0, Math.PI * 2); x.stroke();
    // Apex 1513 logo plate
    x.fillStyle = '#131517'; R(0.245, 0.022, 0.492, 0.125, 10); x.fill();
    x.fillStyle = '#d3272e'; x.beginPath(); x.moveTo(u(0.258), t(0.108)); x.lineTo(u(0.276), t(0.040)); x.lineTo(u(0.290), t(0.108)); x.closePath(); x.fill();
    x.fillStyle = '#131517'; x.beginPath(); x.moveTo(u(0.265), t(0.098)); x.lineTo(u(0.276), t(0.056)); x.lineTo(u(0.285), t(0.098)); x.closePath(); x.fill();
    x.textAlign = 'left'; x.fillStyle = '#e8ebee'; x.font = '900 46px Arial, Helvetica, sans-serif';
    x.fillText('Apex', u(0.281), t(0.078));
    x.fillStyle = '#e0362f'; x.fillText('1513', u(0.384), t(0.078));
    // 3-pole breaker block (dark) — levers painted here + 3D levers in cb.js
    x.fillStyle = '#0d0f11'; R(0.250, 0.165, 0.540, 0.478, 14); x.fill();
    x.strokeStyle = '#4a5055'; x.lineWidth = 3; R(0.250, 0.165, 0.540, 0.478, 14); x.stroke();
    [0.305, 0.388, 0.471].forEach(function (cx) {
      x.fillStyle = '#23272b'; R(cx - 0.030, 0.195, cx + 0.030, 0.452, 8); x.fill();
      x.fillStyle = '#191c1f'; R(cx - 0.020, 0.245, cx + 0.020, 0.330, 6); x.fill();
      x.fillStyle = '#b9c0c6'; x.font = '700 15px Arial, sans-serif'; x.textAlign = 'center';
      x.fillText('ON', u(cx), t(0.185)); x.fillText('OFF', u(cx), t(0.442));
      x.fillStyle = '#9aa2a9'; R(cx - 0.003, 0.330, cx + 0.003, 0.400, 3); x.fill();
    });
    // 208 V + ratings + Water Control
    x.textAlign = 'left';
    x.fillStyle = '#e3e7ea'; x.font = '700 44px Arial, sans-serif'; x.fillText('208 V', u(0.283), t(0.545));
    x.fillStyle = '#c8ced3'; x.font = '600 18px Arial, sans-serif';
    x.fillText('1.5 kW', u(0.408), t(0.510)); x.fillText('13.56 MHz', u(0.408), t(0.548)); x.fillText('200-240 V~', u(0.408), t(0.586));
    x.fillStyle = '#d3d8dc'; x.font = '600 24px Arial, sans-serif'; x.fillText('Water Control', u(0.283), t(0.612));
    // small round connector + "3.0 A Max" + warning triangle
    x.fillStyle = '#191c1f'; x.beginPath(); x.arc(u(0.328), t(0.655), 23, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#c9a34f'; x.lineWidth = 5; x.beginPath(); x.arc(u(0.328), t(0.655), 14, 0, Math.PI * 2); x.stroke();
    x.fillStyle = '#cfd4d8'; x.font = '600 19px Arial, sans-serif'; x.fillText('3.0 A Max', u(0.290), t(0.742));
    x.strokeStyle = '#dfe3e6'; x.lineWidth = 5; x.lineJoin = 'round';
    x.beginPath(); x.moveTo(u(0.262), t(0.675)); x.lineTo(u(0.310), t(0.792)); x.lineTo(u(0.214), t(0.792)); x.closePath(); x.stroke();
    x.fillStyle = '#dfe3e6'; x.font = '900 34px Arial, sans-serif'; x.textAlign = 'center'; x.fillText('!', u(0.262), t(0.752));
    // water fitting seats (metallic block backdrop; 3D blocks on top)
    function waterSeat(cx, cy) {
      const g2 = x.createLinearGradient(u(cx) - 70, t(cy) - 55, u(cx) + 70, t(cy) + 55);
      g2.addColorStop(0, '#b8bec4'); g2.addColorStop(0.5, '#8d949b'); g2.addColorStop(1, '#5f666c');
      x.fillStyle = g2; R(cx - 0.058, cy - 0.112, cx + 0.058, cy + 0.112, 10); x.fill();
    }
    waterSeat(0.112, 0.805); waterSeat(0.868, 0.805);
    // Max Pressure label
    x.fillStyle = '#e9e7df'; R(0.070, 0.912, 0.238, 0.965, 4); x.fill();
    x.strokeStyle = '#1b1b1b'; x.lineWidth = 2; R(0.070, 0.912, 0.238, 0.965, 4); x.stroke();
    x.fillStyle = '#151515'; x.font = '700 14px Arial, sans-serif'; x.textAlign = 'center';
    x.fillText('Max Pressure', u(0.154), t(0.930)); x.fillText('80 psi (345 kPa)', u(0.154), t(0.951));
    // User 25-pin D-Sub seat (vertical)
    x.save(); x.translate(u(0.636), t(0.430)); x.rotate(-Math.PI / 2);
    x.fillStyle = '#111315'; rr(x, -78, -26, 156, 52, 20); x.fill();
    x.fillStyle = '#262a2e'; rr(x, -68, -18, 136, 36, 15); x.fill();
    x.fillStyle = '#c9ced3';
    for (let i = 0; i < 13; i++) for (let j = 0; j < 2; j++) { x.beginPath(); x.arc(-60 + i * 10, -6.5 + j * 13, 2.4, 0, Math.PI * 2); x.fill(); }
    x.restore();
    x.save(); x.translate(u(0.594), t(0.430)); x.rotate(-Math.PI / 2); x.fillStyle = '#cfd4d8'; x.font = '600 22px Arial, sans-serif'; x.textAlign = 'center'; x.fillText('User', 0, 0); x.restore();
    // CEX In / Out
    [[0.106, 'In'], [0.224, 'Out']].forEach(function (p) {
      x.fillStyle = '#121416'; x.beginPath(); x.arc(u(0.628), t(p[0]), 20, 0, Math.PI * 2); x.fill();
      x.strokeStyle = '#c9a34f'; x.lineWidth = 4; x.beginPath(); x.arc(u(0.628), t(p[0]), 11, 0, Math.PI * 2); x.stroke();
      x.fillStyle = '#cfd4d8'; x.font = '600 20px Arial, sans-serif'; x.textAlign = 'right'; x.fillText(p[1], u(0.612), t(p[0]));
    });
    x.textAlign = 'right'; x.fillStyle = '#d3d8dc'; x.font = '700 24px Arial, sans-serif'; x.fillText('CEX', u(0.612), t(0.168));
    // two white calibration stickers (vertical)
    function calSticker(x0, t0, x1, t1, rows) {
      x.fillStyle = '#e7e7e2'; R(x0, t0, x1, t1, 8); x.fill();
      x.fillStyle = '#55595d';
      for (let i = 0; i < rows; i++) { const yy = t(t0 + 0.018) + i * ((t1 - t0) * H - 22) / rows; x.fillRect(u(x0 + 0.13), yy, (x1 - x0 - 0.27) * W, 3); }
    }
    calSticker(0.696, 0.100, 0.733, 0.452, 15); calSticker(0.740, 0.108, 0.777, 0.452, 15);
    // BIAS RF GEN A45 sticker
    x.fillStyle = '#f1f0ea'; R(0.672, 0.485, 0.766, 0.625, 8); x.fill();
    x.strokeStyle = '#1c1c1c'; x.lineWidth = 2; R(0.672, 0.485, 0.766, 0.625, 8); x.stroke();
    x.fillStyle = '#d3272e'; x.font = '900 19px Arial, sans-serif'; x.textAlign = 'left'; x.fillText('AE', u(0.684), t(0.514));
    x.fillStyle = '#161616'; x.font = '800 23px Arial, sans-serif';
    x.fillText('BIAS', u(0.697), t(0.545)); x.fillText('RF GEN', u(0.684), t(0.575)); x.fillText('A45', u(0.697), t(0.605));
    // 6 status LEDs + labels
    ['AC On', 'RF On', 'Interlock', 'Power Limit', 'Overtemp', 'Alarm'].forEach(function (nm, i) {
      const cy = 0.095 + i * 0.060;
      x.fillStyle = '#101214'; x.beginPath(); x.arc(u(0.818), t(cy), 15, 0, Math.PI * 2); x.fill();
      x.strokeStyle = '#565c62'; x.lineWidth = 2; x.beginPath(); x.arc(u(0.818), t(cy), 15, 0, Math.PI * 2); x.stroke();
      x.fillStyle = '#dfe3e6'; x.font = '700 21px Arial, sans-serif'; x.textAlign = 'left'; x.fillText(nm, u(0.845), t(cy + 0.001));
    });
    // Host 9-pin D-Sub seat (vertical)
    x.save(); x.translate(u(0.870), t(0.550)); x.rotate(-Math.PI / 2);
    x.fillStyle = '#111315'; rr(x, -52, -20, 104, 40, 15); x.fill();
    x.fillStyle = '#262a2e'; rr(x, -42, -13, 84, 26, 11); x.fill();
    x.fillStyle = '#c9ced3';
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { x.beginPath(); x.arc(-26 + i * 13, -5 + j * 10, 2.3, 0, Math.PI * 2); x.fill(); }
    x.restore();
    x.save(); x.translate(u(0.828), t(0.550)); x.rotate(-Math.PI / 2); x.fillStyle = '#cfd4d8'; x.font = '600 22px Arial, sans-serif'; x.textAlign = 'center'; x.fillText('Host', 0, 0); x.restore();
    // N-type RF output seat
    const g3 = x.createLinearGradient(u(0.44), t(0.75), u(0.56), t(0.95));
    g3.addColorStop(0, '#c9cfd4'); g3.addColorStop(1, '#7e858c');
    x.fillStyle = g3; R(0.437, 0.752, 0.555, 0.948, 10); x.fill();
    x.fillStyle = '#0e1012'; x.beginPath(); x.arc(u(0.496), t(0.850), 38, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#e1e5e8'; x.lineWidth = 5; x.beginPath(); x.arc(u(0.496), t(0.850), 31, 0, Math.PI * 2); x.stroke();
    // ground stud seat + earth symbol
    x.fillStyle = '#b7bdc3'; R(0.638, 0.742, 0.682, 0.828, 4); x.fill();
    x.strokeStyle = '#e8ebee'; x.lineWidth = 3;
    x.beginPath(); x.moveTo(u(0.660), t(0.858)); x.lineTo(u(0.660), t(0.895)); x.moveTo(u(0.640), t(0.900)); x.lineTo(u(0.680), t(0.900));
    x.moveTo(u(0.648), t(0.920)); x.lineTo(u(0.672), t(0.920)); x.moveTo(u(0.656), t(0.940)); x.lineTo(u(0.664), t(0.940)); x.stroke();
    return tex(c);
  };

  /* Advanced Energy Paramount 3013 — front panel (bright silver louvre sheet):
     7 horizontal vent-slot rows, black Paramount 3013 badge (3D plate), black
     right status strip (6 LEDs + Service + 9-pin D-Sub), QR sticker, AE badge. */
  T.paramountFace = function () {
    const W = 1280, H = 512;
    const c = mk(W, H), x = c.getContext('2d');
    const u = function (v) { return v * W; }, t = function (v) { return v * H; };
    const R = function (x0, t0, x1, t1, rad) { rr(x, u(x0), t(t0), (x1 - x0) * W, (t1 - t0) * H, rad || 0); };
    // bright silver-grey painted sheet metal
    x.fillStyle = '#b6bbbf'; x.fillRect(0, 0, W, H);
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(255,255,255,0.34)'); g.addColorStop(0.35, 'rgba(255,255,255,0.06)'); g.addColorStop(1, 'rgba(0,0,0,0.22)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 1600; i++) {
      const v = 150 + Math.random() * 60 | 0;
      x.fillStyle = 'rgba(' + v + ',' + (v + 2) + ',' + (v + 4) + ',0.15)';
      x.fillRect(Math.random() * W, Math.random() * H, 24 + Math.random() * 130, 1 + Math.random() * 2.2);
    }
    // bezel groove
    x.strokeStyle = 'rgba(40,44,48,0.55)'; x.lineWidth = 5; R(0.008, 0.020, 0.992, 0.980, 22); x.stroke();
    x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 2; R(0.014, 0.034, 0.986, 0.966, 18); x.stroke();
    // corner screws
    [[0.030, 0.070], [0.970, 0.070], [0.030, 0.930], [0.970, 0.930]].forEach(function (p) {
      x.fillStyle = '#6f757b'; x.beginPath(); x.arc(u(p[0]), t(p[1]), 14, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#2a2d30'; x.beginPath(); x.arc(u(p[0]), t(p[1]), 6.5, 0, Math.PI * 2); x.fill();
    });
    // louvre field (rounded-rect recess) — 7 horizontal slot rows
    const LX0 = 0.205, LX1 = 0.795, LT0 = 0.105, LT1 = 0.955;
    x.fillStyle = '#8f959a'; R(LX0 - 0.010, LT0 - 0.024, LX1 + 0.010, LT1 + 0.024, 112); x.fill();
    x.fillStyle = '#1b1e21'; R(LX0, LT0, LX1, LT1, 98); x.fill();
    const rows = 7, rh = (LT1 - LT0) / rows;
    for (let i = 0; i < rows; i++) {
      const st = LT0 + i * rh;
      const gg = x.createLinearGradient(0, t(st + 0.004), 0, t(st + rh * 0.62));
      gg.addColorStop(0, '#cfd4d7'); gg.addColorStop(0.55, '#a9afb4'); gg.addColorStop(1, '#7f868b');
      x.fillStyle = gg; R(LX0 + 0.012, st + rh * 0.05, LX1 - 0.012, st + rh * 0.62, 24); x.fill();
      x.fillStyle = '#0e1012'; R(LX0 + 0.018, st + rh * 0.62, LX1 - 0.018, st + rh * 0.985, 20); x.fill();
    }
    // right black status strip
    x.fillStyle = '#131517'; R(0.806, 0.115, 0.968, 0.965, 20); x.fill();
    x.strokeStyle = '#3c4146'; x.lineWidth = 3; R(0.806, 0.115, 0.968, 0.965, 20); x.stroke();
    x.textBaseline = 'middle';
    ['AC On', 'RF On', 'Interlock', 'Power Limit', 'Over Temp', 'Alarm'].forEach(function (nm, i) {
      const cy = 0.205 + i * 0.088;
      x.fillStyle = '#080a0b'; x.beginPath(); x.arc(u(0.832), t(cy), 14, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#d5d9dc'; x.font = '700 22px Arial, sans-serif'; x.textAlign = 'left';
      x.fillText(nm, u(0.850), t(cy + 0.003));
    });
    x.fillStyle = '#c3c8cc'; x.font = '600 20px Arial, sans-serif'; x.textAlign = 'center';
    x.fillText('Service', u(0.888), t(0.742));
    // 9-pin D-Sub seat
    x.save(); x.translate(u(0.888), t(0.855)); x.rotate(-Math.PI / 2);
    x.fillStyle = '#0b0d0e'; rr(x, -52, -22, 104, 44, 14); x.fill();
    x.strokeStyle = '#8b9298'; x.lineWidth = 3; rr(x, -42, -14, 84, 28, 11); x.stroke();
    x.restore();
    // QR / barcode sticker (top-left, vertical)
    x.fillStyle = '#f1f1ee'; R(0.028, 0.075, 0.082, 0.500, 6); x.fill();
    x.fillStyle = '#16181a';
    (function () {
      const qx = u(0.036), qy = t(0.095), cell = 9;
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if ((i * 5 + j * 3 + i * j) % 3 !== 0) x.fillRect(qx + i * cell, qy + j * cell, cell - 1.5, cell - 1.5);
      for (let i = 0; i < 4; i++) { x.fillRect(qx, qy + 64 + i * 8, 20, 5); x.fillRect(qx + 30, qy + 64 + i * 8, 28, 5); }
      for (let i = 0; i < 26; i++) x.fillRect(qx, qy + 106 + i * 11, 50 + ((i * 7) % 3) * 8, 4);
      x.fillStyle = '#16181a'; x.fillRect(u(0.074), t(0.075), u(0.008), t(0.425));
    })();
    // AE badge (top-right)
    x.fillStyle = '#9aa0a5'; R(0.840, 0.028, 0.958, 0.100, 8); x.fill();
    x.strokeStyle = '#6e7479'; x.lineWidth = 3; R(0.846, 0.040, 0.952, 0.088, 5); x.stroke();
    x.fillStyle = '#4c5155'; x.font = '900 26px Arial, sans-serif'; x.textAlign = 'center'; x.fillText('AE', u(0.899), t(0.066));
    return tex(c);
  };

  /* black "Paramount 3013" badge plate (3D plate decal) */
  T.paramountBadge = function () {
    const c = mk(512, 112), x = c.getContext('2d');
    x.fillStyle = '#0d0e10'; x.fillRect(0, 0, 512, 112);
    x.fillStyle = '#e8862a';
    x.beginPath(); x.moveTo(14, 88); x.lineTo(36, 28); x.lineTo(58, 88); x.closePath(); x.fill();
    x.fillStyle = '#0d0e10';
    x.beginPath(); x.moveTo(27, 80); x.lineTo(36, 50); x.lineTo(45, 80); x.closePath(); x.fill();
    x.fillStyle = '#e8862a'; x.fillRect(64, 50, 9, 36);
    x.fillStyle = '#f2f3f4'; x.font = '800 50px Arial, Helvetica, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle';
    x.fillText('Paramount', 86, 52);
    x.fillStyle = '#e8862a'; x.font = '800 24px Arial, sans-serif'; x.fillText('3013', 424, 80);
    return tex(c);
  };

  /* Paramount 3013 top connector deck (perforated plate + painted labels,
     3D connectors sit on top in cb.js) */
  T.paramountConn = function () {
    const W = 1024, H = 768;
    const c = mk(W, H), x = c.getContext('2d');
    const u = function (v) { return v * W; }, t = function (v) { return v * H; };
    const R = function (x0, t0, x1, t1, rad) { rr(x, u(x0), t(t0), (x1 - x0) * W, (t1 - t0) * H, rad || 0); };
    // dark perforated panel
    x.fillStyle = '#2c3034'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#0f1113';
    for (let j = 0; j < 37; j++) for (let i = 0; i < 49; i++) {
      const cx = 8 + i * 21 + (j % 2 ? 10.5 : 0), cy = 8 + j * 21;
      x.beginPath(); x.arc(cx, cy, 5.0, 0, Math.PI * 2); x.fill();
    }
    // solid label plates
    function plate(x0, t0, x1, t1, bg, border) {
      x.fillStyle = bg; R(x0, t0, x1, t1, 8); x.fill();
      x.strokeStyle = border || '#555c62'; x.lineWidth = 3; R(x0, t0, x1, t1, 8); x.stroke();
    }
    // zones
    plate(0.030, 0.250, 0.315, 0.640, '#484e54');     // AC input
    plate(0.345, 0.250, 0.615, 0.640, '#484e54');     // RF output
    plate(0.640, 0.250, 0.975, 0.640, '#484e54');     // water
    plate(0.035, 0.690, 0.345, 0.955, '#484e54');     // user I/O
    plate(0.700, 0.690, 0.975, 0.955, '#484e54');     // service
    // top row zone (CEX coax / DIP / D-Sub)
    plate(0.040, 0.030, 0.950, 0.175, '#3f454b');
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#eef1f3'; x.font = '700 24px Arial, sans-serif';
    x.fillText('AC INPUT  208 V  3~  50/60 Hz', u(0.172), t(0.300));
    x.fillText('RF OUTPUT  13.56 MHz', u(0.480), t(0.300));
    x.fillText('WATER  OUT / IN', u(0.808), t(0.300));
    x.fillText('USER I/O  25P', u(0.190), t(0.740));
    x.fillText('CEX / SYNC', u(0.290), t(0.100));
    x.fillText('CFG', u(0.640), t(0.100));
    x.fillText('HOST 9P', u(0.870), t(0.100));
    x.fillStyle = '#c9d0d6'; x.font = '600 18px Arial, sans-serif';
    x.fillText('WARNING — DISCONNECT POWER BEFORE SERVICING', u(0.5), t(0.675));
    x.fillStyle = '#e2e6e9'; x.font = '600 20px Arial, sans-serif';
    x.fillText('OUT', u(0.74) - 0.072 * W, t(0.560)); x.fillText('IN', u(0.88) - 0.020 * W, t(0.560));
    x.fillText('PE', u(0.52), t(0.930));
    x.fillStyle = '#f0c23a'; x.font = '700 18px Arial, sans-serif';
    x.fillText('208 VAC 3-PHASE  13.2 A/PH  3x20 A FUSE', u(0.172), t(0.610));
    x.fillStyle = '#d5dade'; x.font = '600 18px Arial, sans-serif';
    x.fillText('AC IN', u(0.172), t(0.335)); x.fillText('N-TYPE', u(0.480), t(0.610)); x.fillText('MAINS EARTH', u(0.52), t(0.895));
    return tex(c);
  };

  /* ---------- 16. nameplates for chamber / VTM / LL ---------- */
  T.nameplate = function (str, sub) {
    const c = mk(512, 160), x = c.getContext('2d');
    x.fillStyle = '#2b3035'; x.fillRect(0, 0, 512, 160);
    x.strokeStyle = '#aeb4b9'; x.lineWidth = 6; x.strokeRect(5, 5, 502, 150);
    x.fillStyle = '#e8ecef'; x.font = '800 64px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(str, 256, sub ? 60 : 82);
    if (sub) { x.fillStyle = '#9fb0bd'; x.font = '600 28px Arial, sans-serif'; x.fillText(sub, 256, 116); }
    return tex(c);
  };

  /* ---------- 17. painted model marks ---------- */
  T.lamKiyo = function () {
    return T.text('Lam Kiyo', { w: 512, h: 112, color: '#4b5056', align: 'left', size: 66, weight: '700', pad: 10 });
  };
  T.plateRail = function () {
    return T.text('LIFT CONTROL', { w: 512, h: 160, bg: '#2b3035', color: '#e8ecef', size: 52, weight: '800', border: '#aeb4b9', borderW: 8 });
  };
  T.vtmPlate = function () { return T.nameplate('VTM', '2300 Vacuum Transfer Module'); };
  T.llPlate = function () { return T.nameplate('LOAD LOCK', 'A / B'); };
  T.efemPlate = function () { return T.nameplate('EFEM', 'Equipment Front End Module'); };

  /* ---------- 18. contact AO blob ---------- */
  T.ao = function () {
    const c = mk(256, 256), x = c.getContext('2d');
    const g = x.createRadialGradient(128, 128, 8, 128, 128, 128);
    g.addColorStop(0, 'rgba(0,0,0,0.82)'); g.addColorStop(0.55, 'rgba(0,0,0,0.42)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    return tex(c);
  };

  /* ================= 19. drawing-accurate 2D-drawing label set ================= */
  /* WARNING: yellow header + pictogram + dark text block + yellow triangle */
  T.warnLabelA = function () {
    const c = mk(640, 256), x = c.getContext('2d');
    x.fillStyle = '#f1f0ea'; x.fillRect(0, 0, 640, 256);
    x.strokeStyle = '#1b1b1b'; x.lineWidth = 8; x.strokeRect(4, 4, 632, 248);
    x.fillStyle = '#f2c51d'; x.fillRect(8, 8, 624, 54);
    x.fillStyle = '#141414'; x.font = '900 38px Arial, sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'left';
    x.fillText('\u26A0 WARNING', 22, 36);
    x.font = '700 20px Arial, sans-serif'; x.textAlign = 'right'; x.fillText('LAM RESEARCH', 624, 36); x.textAlign = 'left';
    // left pictogram box
    x.fillStyle = '#e9e6da'; x.fillRect(16, 72, 128, 168); x.strokeStyle = '#151515'; x.lineWidth = 5; x.strokeRect(16, 72, 128, 168);
    x.fillStyle = '#161616'; x.beginPath(); x.moveTo(82, 92); x.quadraticCurveTo(128, 138, 108, 190); x.quadraticCurveTo(94, 216, 62, 216); x.quadraticCurveTo(34, 196, 44, 150); x.quadraticCurveTo(56, 110, 82, 92); x.fill();
    x.fillStyle = '#e9e6da'; x.beginPath(); x.moveTo(80, 128); x.quadraticCurveTo(104, 156, 92, 186); x.quadraticCurveTo(76, 196, 68, 170); x.quadraticCurveTo(66, 146, 80, 128); x.fill();
    // dark text block
    x.fillStyle = '#141414'; x.fillRect(154, 72, 286, 168);
    x.fillStyle = '#f1f0ea'; x.font = '800 20px Arial, sans-serif';
    const wl = ['Hazardous voltage inside.', 'Disconnect power before', 'servicing. RF injury hazard.', 'Authorized personnel only.'];
    wl.forEach(function (t, i) { x.fillText(t, 164, 96 + i * 36); });
    // hazard triangle (right)
    hazardTriangle(x, 550, 158, 118);
    return tex(c);
  };
  /* red header WARNING with two yellow triangles + centre text */
  T.dangerLabelB = function () {
    const c = mk(640, 288), x = c.getContext('2d');
    x.fillStyle = '#f3f2ee'; x.fillRect(0, 0, 640, 288);
    x.strokeStyle = '#161616'; x.lineWidth = 8; x.strokeRect(4, 4, 632, 280);
    x.fillStyle = '#b3271e'; x.fillRect(10, 10, 430, 52);
    x.fillStyle = '#fff'; x.font = '900 34px Arial, sans-serif'; x.textBaseline = 'middle'; x.fillText('\u25B2 WARNING', 24, 37);
    hazardTriangle(x, 96, 142, 116);
    x.fillStyle = '#141414'; x.font = '700 14px Arial, sans-serif'; x.textAlign = 'center';
    x.fillText('RF RADIATION', 96, 228); x.fillText('HAZARD', 96, 247);
    x.fillStyle = '#141414'; x.fillRect(176, 76, 296, 156);
    x.fillStyle = '#f3f2ee'; x.font = '700 17px Arial, sans-serif'; x.textAlign = 'left';
    const dl = ['13.56 MHz RF power is', 'present inside this cover.', 'Turn OFF and lock out', 'power before opening.', 'Personal injury may result.'];
    dl.forEach(function (t, i) { x.fillText(t, 188, 98 + i * 27); });
    hazardTriangle(x, 552, 142, 116);
    x.textAlign = 'center'; x.fillStyle = '#141414'; x.font = '700 14px Arial, sans-serif';
    x.fillText('ELECTRIC', 552, 228); x.fillText('SHOCK', 552, 247);
    x.textAlign = 'left';
    return tex(c);
  };
  /* small yellow-header warning */
  T.warnSmallC = function () {
    const c = mk(512, 168), x = c.getContext('2d');
    x.fillStyle = '#f2f1ec'; x.fillRect(0, 0, 512, 168);
    x.strokeStyle = '#181818'; x.lineWidth = 6; x.strokeRect(3, 3, 506, 162);
    x.fillStyle = '#f0c41d'; x.fillRect(8, 8, 496, 48);
    x.fillStyle = '#141414'; x.font = '900 32px Arial, sans-serif'; x.textBaseline = 'middle';
    x.fillText('\u25B2 WARNING', 22, 33);
    x.font = '700 19px Arial, sans-serif'; x.fillStyle = '#1a1a1a';
    x.fillText('Moving parts \u00B7 Pinch hazard \u00B7 Keep hands clear', 20, 82);
    x.font = '600 17px Arial, sans-serif'; x.fillStyle = '#333';
    x.fillText('Allow machinery to stop before maintenance.', 20, 112);
    x.fillText('Lock out power before removing panels.', 20, 138);
    return tex(c);
  };
  /* white NOTICE instruction block */
  T.whiteNote = function () {
    const c = mk(512, 224), x = c.getContext('2d');
    x.fillStyle = '#f1f1ec'; x.fillRect(0, 0, 512, 224);
    x.strokeStyle = '#3a3a36'; x.lineWidth = 4; x.strokeRect(2, 2, 508, 220);
    x.fillStyle = '#e8c62a'; x.fillRect(8, 8, 496, 38);
    x.fillStyle = '#1c1c1a'; x.font = '900 24px Arial, sans-serif'; x.textBaseline = 'middle'; x.fillText('NOTICE', 18, 27);
    x.font = '600 16px Arial, sans-serif'; x.fillStyle = '#333';
    const nl = ['Inspect seals and bolts before', 'each shift. Keep surfaces clean.', 'Only trained service staff may', 'operate this equipment.', 'Refer to manual 660-032596.', 'Revision C  \u00B7  Lam Kiyo'];
    nl.forEach(function (t, i) { x.fillText(t, 18, 64 + i * 25); });
    return tex(c);
  };
  /* small square hazard-triangle sticker */
  T.triSticker = function () {
    const c = mk(128, 128), x = c.getContext('2d');
    x.fillStyle = '#f4f4ef'; x.fillRect(0, 0, 128, 128);
    x.strokeStyle = '#161616'; x.lineWidth = 5; x.strokeRect(3, 3, 122, 122);
    hazardTriangle(x, 64, 66, 96, '#f1c51d');
    return tex(c);
  };
  /* gold/bronze square label (bias match) */
  T.goldLabel = function () {
    const c = mk(160, 128), x = c.getContext('2d');
    x.fillStyle = '#c79a35'; x.fillRect(0, 0, 160, 128);
    x.strokeStyle = '#3a2c10'; x.lineWidth = 5; x.strokeRect(3, 3, 154, 122);
    x.fillStyle = '#161310'; x.fillRect(18, 20, 54, 88);
    x.fillStyle = '#c79a35'; x.fillRect(30, 40, 30, 12);
    x.fillStyle = '#f1c51d'; x.fillRect(84, 18, 60, 92);
    hazardTriangle(x, 114, 68, 62, '#f1c51d');
    return tex(c);
  };
  /* fine diamond perforated mesh for tier-3 grille */
  T.perfDiamond = function () {
    const c = mk(256, 256), x = c.getContext('2d');
    x.fillStyle = '#e7e7e3'; x.fillRect(0, 0, 256, 256);
    x.strokeStyle = 'rgba(175,178,176,0.55)'; x.lineWidth = 1;
    for (let i = -16; i < 32; i++) {
      x.beginPath(); x.moveTo(i * 16, 0); x.lineTo(i * 16 + 256, 256); x.stroke();
      x.beginPath(); x.moveTo(i * 16, 0); x.lineTo(i * 16 - 256, 256); x.stroke();
    }
    x.fillStyle = '#454a50';
    const dx = 14, dy = 8;
    for (let j = 0; j <= 256 / dy; j++) {
      for (let i = 0; i <= 256 / dx + 1; i++) {
        const cx = i * dx + (j % 2 ? dx / 2 : 0), cy = (j * dy) % 256;
        x.beginPath(); x.arc(cx, cy, 2.7, 0, Math.PI * 2); x.fill();
      }
    }
    return tex(c);
  };
  /* dense vertical slits block (lower lift column) */
  T.ventDense = function () {
    const c = mk(256, 512), x = c.getContext('2d');
    x.fillStyle = '#e8e9e5'; x.fillRect(0, 0, 256, 512);
    x.fillStyle = '#4e545b';
    for (let i = 0; i < 17; i++) x.fillRect(10 + i * 14.4, 16, 6.2, 318);
    x.fillStyle = '#b9bcb9'; x.fillRect(0, 346, 256, 6);
    x.fillStyle = '#9a9ea1'; x.fillRect(0, 352, 256, 2);
    x.fillStyle = '#565c62';
    for (let i = 0; i < 20; i++) x.fillRect(6 + i * 12.4, 368, 5, 56);
    for (let i = 0; i < 20; i++) x.fillRect(12 + i * 12.4, 434, 5, 58);
    return tex(c);
  };
  /* lift-control gauge block (two square meters, title, text lines) */
  T.gaugeBlock = function () {
    const c = mk(512, 640), x = c.getContext('2d');
    x.fillStyle = '#e9e9e4'; x.fillRect(0, 0, 512, 640);
    x.strokeStyle = '#b9bcbb'; x.lineWidth = 4; x.strokeRect(2, 2, 508, 636);
    x.fillStyle = '#d2d4d2'; rr(x, 140, 22, 232, 50, 12); x.fill();
    x.strokeStyle = '#8e9294'; x.lineWidth = 3; rr(x, 140, 22, 232, 50, 12); x.stroke();
    x.fillStyle = '#4d5257'; x.font = '800 24px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('LIFT CONTROL', 256, 48);
    [0, 1].forEach(function (k) {
      const mx = 68 + k * 198, my = 106;
      x.fillStyle = '#c9cccb'; x.fillRect(mx, my, 178, 200);
      x.strokeStyle = '#7e8286'; x.lineWidth = 6; x.strokeRect(mx, my, 178, 200);
      x.fillStyle = '#eef0ee'; x.fillRect(mx + 14, my + 14, 150, 172);
      x.strokeStyle = '#9aa0a6'; x.lineWidth = 2; x.strokeRect(mx + 14, my + 14, 150, 172);
      x.strokeStyle = '#2b3036'; x.lineWidth = 5;
      x.beginPath(); x.arc(mx + 52, my + 98, 27, Math.PI * 0.8, Math.PI * 2.1); x.stroke();
      x.beginPath(); x.arc(mx + 124, my + 98, 27, Math.PI * 0.8, Math.PI * 2.1); x.stroke();
      x.beginPath(); x.moveTo(mx + 52, my + 98); x.lineTo(mx + 68, my + 77); x.stroke();
      x.beginPath(); x.moveTo(mx + 124, my + 98); x.lineTo(mx + 108, my + 79); x.stroke();
      x.fillStyle = '#3a3f44'; x.font = '700 17px Arial, sans-serif';
      x.fillText('VAC', mx + 52, my + 156); x.fillText('LOAD', mx + 124, my + 156);
    });
    x.fillStyle = '#c8281c'; x.beginPath(); x.arc(446, 44, 13, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#6f7478'; x.lineWidth = 5;
    [352, 402, 452, 502, 556].forEach(function (y, i) { x.beginPath(); x.moveTo(40, y); x.lineTo(472 - (i % 2) * 120, y); x.stroke(); });
    x.strokeStyle = '#8c9094'; x.lineWidth = 3; x.strokeRect(28, 330, 456, 254);
    return tex(c);
  };
  /* green gauge face variant not needed */

  /* ---------- 30. Bias Match (Lam 832-038915-101) real-part textures ---------- */
  /* red COMET wordmark on transparent ground (white band is the mesh) */
  T.cometText = function () {
    const c = mk(512, 256), x = c.getContext('2d');
    x.fillStyle = '#c81f1a'; x.font = '900 122px Arial Black, Arial, sans-serif';
    x.textAlign = 'left'; x.textBaseline = 'middle';
    x.fillText('COMET', 14, 118);
    x.fillStyle = '#2c3034'; x.font = '700 26px Arial, sans-serif';
    x.fillText('VACUUM VARIABLE', 20, 204);
    x.fillText('CAPACITOR', 20, 234);
    x.font = '600 22px Arial, sans-serif'; x.fillStyle = '#555b61';
    x.fillText('CFMN-100', 350, 204);
    x.fillText('100 pF / 5 kV', 350, 234);
    return tex(c);
  };
  /* Bias Match drawer nameplate */
  T.bmPlate = function () {
    const c = mk(768, 160), x = c.getContext('2d');
    x.fillStyle = '#23282d'; x.fillRect(0, 0, 768, 160);
    x.strokeStyle = '#c3c9cf'; x.lineWidth = 6; x.strokeRect(4, 4, 760, 152);
    x.fillStyle = '#f0f3f5'; x.textAlign = 'left'; x.textBaseline = 'middle';
    x.font = '900 62px Arial, sans-serif'; x.fillText('BIAS MATCH', 26, 62);
    x.fillStyle = '#a9b6c1'; x.font = '700 34px Arial, sans-serif';
    x.fillText('LAM 832-038915-101   REV B', 28, 122);
    x.fillStyle = '#e0b02a'; x.fillRect(628, 22, 112, 112);
    hazardTriangle(x, 684, 84, 84, '#f1c51d');
    return tex(c);
  };
  /* green control PCB top silkscreen (traces, pads, silk lines) */
  T.pcbTop = function () {
    const c = mk(512, 768), x = c.getContext('2d');
    x.fillStyle = '#1c6538'; x.fillRect(0, 0, 512, 768);
    x.strokeStyle = '#2c8a51'; x.lineWidth = 3;
    for (let i = 0; i < 26; i++) {
      x.beginPath();
      x.moveTo((i * 47) % 512, 20);
      x.lineTo((i * 47) % 512, 220 + (i % 5) * 90);
      x.lineTo(((i * 47) % 512) + 70, 300 + (i % 5) * 90);
      x.lineTo(((i * 47) % 512) + 70, 748);
      x.stroke();
    }
    x.strokeStyle = '#3aa262'; x.lineWidth = 2;
    for (let i = 0; i < 18; i++) {
      x.beginPath(); x.moveTo(10, 40 + i * 40); x.lineTo(500, 40 + i * 40); x.stroke();
    }
    x.fillStyle = '#c8a33c';
    for (let i = 0; i < 60; i++) {
      const px = 26 + (i * 83) % 460, py = 30 + (i * 137) % 710;
      x.beginPath(); x.arc(px, py, 5, 0, Math.PI * 2); x.fill();
    }
    x.strokeStyle = '#e8efe6'; x.lineWidth = 3; x.strokeRect(24, 24, 464, 720);
    x.fillStyle = '#e8efe6'; x.font = '700 22px Arial, sans-serif';
    x.fillText('U1', 60, 70); x.fillText('U2', 250, 70); x.fillText('J1', 430, 420); x.fillText('TP1', 60, 700);
    return tex(c);
  };

  /* ---------- 31. TCP Match 13.56 MHz warning sticker (tcp-match-box.jpg) ---------- */
  T.warnRF = function () {
    const c = mk(768, 320), x = c.getContext('2d');
    x.fillStyle = '#f4f3ee'; x.fillRect(0, 0, 768, 320);
    x.strokeStyle = '#161616'; x.lineWidth = 7; x.strokeRect(3, 3, 762, 314);
    /* row 1 : orange WARNING header + 13.56 MHz block */
    x.fillStyle = '#e8590c'; rr(x, 12, 12, 744, 146, 12); x.fill();
    x.fillStyle = '#161616'; rr(x, 224, 22, 214, 46, 6); x.fill();
    x.fillStyle = '#f4f3ee'; x.font = '900 32px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('13.56 MHz', 331, 46);
    x.fillStyle = '#161616'; x.font = '900 34px Arial, sans-serif'; x.textAlign = 'left';
    x.fillText('\u26A0 WARNING', 20, 44);
    hazardTriangle(x, 82, 114, 82);
    hazardTriangle(x, 686, 114, 82);
    x.fillStyle = '#161616'; x.font = '700 14px Arial, sans-serif'; x.textAlign = 'center';
    x.fillText('Radio Frequency', 82, 150); x.fillText('Radiation Hazard', 686, 150);
    x.textAlign = 'left'; x.fillStyle = '#161616'; x.font = '700 18px Arial, sans-serif';
    x.fillText('Can cause serious injury.', 150, 86);
    x.fillText('Turn power off before servicing.', 150, 110);
    x.font = '600 15px Arial, sans-serif';
    x.fillText('RF power present while equipment is energized.', 150, 136);
    /* row 2 : yellow CAUTION sub-label */
    x.fillStyle = '#f4f3ee'; x.fillRect(12, 166, 744, 142);
    x.strokeStyle = '#161616'; x.lineWidth = 5; x.strokeRect(12, 166, 744, 142);
    x.fillStyle = '#f2c51d'; x.fillRect(18, 172, 186, 130);
    hazardTriangle(x, 60, 214, 54);
    x.fillStyle = '#161616'; x.font = '900 22px Arial, sans-serif'; x.textAlign = 'center';
    x.fillText('CAUTION', 140, 222); x.font = '700 13px Arial, sans-serif'; x.fillText('13.56 MHz', 140, 248);
    x.fillStyle = '#161616'; x.font = '700 20px Arial, sans-serif'; x.textAlign = 'left';
    x.fillText('\u8acb\u5148\u95dc\u9589\u96fb\u6e90\u5f8c\u518d\u6253\u958b', 224, 204);
    x.fillText('\u9ad8\u5468\u6ce2\u8f1b\u5c04\u5371\u96aa', 224, 234);
    x.fillStyle = '#333'; x.font = '600 15px Arial, sans-serif';
    x.fillText('Disconnect RF power before opening.', 224, 272);
    x.fillText('Authorized service personnel only.', 224, 292);
    hazardTriangle(x, 704, 240, 62);
    return tex(c);
  };
  /* round process manometer gauge face */
  T.manoGauge = function () {
    const c = mk(256, 256), x = c.getContext('2d');
    x.fillStyle = '#1e2226'; x.fillRect(0, 0, 256, 256);
    x.fillStyle = '#eef0ee'; x.beginPath(); x.arc(128, 128, 108, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#2b3036'; x.lineWidth = 8; x.beginPath(); x.arc(128, 128, 108, 0, Math.PI * 2); x.stroke();
    x.strokeStyle = '#22262a';
    for (let i = 0; i < 21; i++) {
      const a = Math.PI * (0.75 + i * 0.075);
      const r0 = i % 5 === 0 ? 80 : 90;
      x.lineWidth = i % 5 === 0 ? 4 : 2;
      x.beginPath(); x.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0); x.lineTo(128 + Math.cos(a) * 102, 128 + Math.sin(a) * 102); x.stroke();
    }
    x.fillStyle = '#2b3036'; x.font = '700 18px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('mTorr', 128, 168); x.fillText('0', 62, 158); x.fillText('10', 200, 158);
    x.strokeStyle = '#c9241b'; x.lineWidth = 6; x.beginPath(); x.moveTo(128, 128); x.lineTo(168, 70); x.stroke();
    x.fillStyle = '#2b3036'; x.beginPath(); x.arc(128, 128, 9, 0, Math.PI * 2); x.fill();
    return tex(c);
  };
  /* yellow / black diagonal hazard stripe (LSR top edge) */
  T.hazardStripe = function () {
    const c = mk(512, 64), x = c.getContext('2d');
    x.fillStyle = '#f2c51d'; x.fillRect(0, 0, 512, 64);
    x.fillStyle = '#161616';
    for (let i = -2; i < 12; i++) {
      x.beginPath(); x.moveTo(i * 64, 64); x.lineTo(i * 64 + 32, 64); x.lineTo(i * 64 + 32 + 40, 0); x.lineTo(i * 64 + 40, 0); x.closePath(); x.fill();
    }
    x.strokeStyle = '#161616'; x.lineWidth = 4; x.strokeRect(2, 2, 508, 60);
    return tex(c);
  };

  /* ---------- 32. v23 : fine micro-perforated panel + blue note label ---------- */
  T.perfFine = function () {
    const c = mk(256, 256), x = c.getContext('2d');
    x.fillStyle = '#cfd1cc'; x.fillRect(0, 0, 256, 256);
    x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(0, 0, 256, 2);
    x.fillStyle = '#3b4147';
    for (let j = 0; j < 22; j++) {
      for (let i = 0; i < 23; i++) {
        const cx = i * 12 + (j % 2 ? 6 : 0) + 2, cy = j * 12 + 5;
        if (cx > 254) continue;
        x.beginPath(); x.arc(cx, cy, 2.85, 0, Math.PI * 2); x.fill();
      }
    }
    return tex(c, { repeat: [1, 1] });
  };
  T.blueNote = function () {
    const c = mk(320, 288), x = c.getContext('2d');
    x.fillStyle = '#1c3f78'; x.fillRect(0, 0, 320, 288);
    x.strokeStyle = '#dfe7f2'; x.lineWidth = 6; x.strokeRect(6, 6, 308, 276);
    x.fillStyle = '#eef3fa'; x.font = '900 34px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('CAUTION', 160, 50);
    hazardTriangle(x, 78, 140, 74, '#f2c51d');
    hazardTriangle(x, 242, 140, 74, '#f2c51d');
    x.fillStyle = '#eef3fa'; x.font = '700 19px Arial, sans-serif';
    x.fillText('HOT SURFACE', 160, 208);
    x.fillText('CDA AIR HEATER', 160, 236);
    return tex(c);
  };

  /* hot-surface WARNING label for the D-shaped heater cover (orange header + pictogram + text + triangle) */
  T.warnHot = function () {
    const c = mk(512, 256), x = c.getContext('2d');
    x.fillStyle = '#f4f3ee'; x.fillRect(0, 0, 512, 256);
    x.strokeStyle = '#161616'; x.lineWidth = 6; x.strokeRect(3, 3, 506, 250);
    x.fillStyle = '#e2571b'; x.fillRect(10, 10, 492, 54);
    hazardTriangle(x, 46, 38, 38, '#f4c51d');
    x.fillStyle = '#ffffff'; x.font = '900 38px Arial, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle';
    x.fillText('WARNING', 80, 38);
    x.font = '700 19px Arial, sans-serif'; x.textAlign = 'right'; x.fillText('HOT SURFACE', 494, 38);
    // left pictogram box : hand over hot surface
    x.fillStyle = '#ffffff'; x.fillRect(14, 74, 140, 170); x.strokeStyle = '#161616'; x.lineWidth = 4; x.strokeRect(14, 74, 140, 170);
    x.fillStyle = '#161616'; x.fillRect(26, 94, 116, 14);
    x.strokeStyle = '#c9241b'; x.lineWidth = 5;
    for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(40 + i * 36, 120); x.lineTo(52 + i * 36, 138); x.lineTo(40 + i * 36, 156); x.stroke(); }
    x.fillStyle = '#161616'; x.beginPath(); x.ellipse(88, 206, 34, 20, -0.2, 0, Math.PI * 2); x.fill();
    x.fillRect(60, 170, 14, 48); x.fillRect(78, 160, 14, 56); x.fillRect(96, 166, 14, 50);
    // dark text block
    x.fillStyle = '#141414'; x.fillRect(160, 74, 218, 170);
    x.fillStyle = '#f1f0ea'; x.font = '700 16px Arial, sans-serif'; x.textAlign = 'left';
    const wl = ['Hot surface. Do not touch.', 'Turn off and allow to cool', 'before servicing.', 'Burn hazard. Authorized', 'personnel only.'];
    wl.forEach(function (t, i) { x.fillText(t, 170, 98 + i * 30); });
    // right yellow triangle
    hazardTriangle(x, 446, 152, 104);
    return tex(c);
  };

  /* ================= 33. v24 : tier-2 Bias Match door label set ================= */
  /* top-left yellow CAUTION sticker : yellow header + pictogram box + dark text + yellow triangle */
  T.cautionDoorTop = function () {
    const c = mk(512, 192), x = c.getContext('2d');
    x.fillStyle = '#f4f3ee'; x.fillRect(0, 0, 512, 192);
    x.strokeStyle = '#161616'; x.lineWidth = 7; x.strokeRect(4, 4, 504, 184);
    x.fillStyle = '#f2c51d'; x.fillRect(8, 8, 496, 48);
    x.fillStyle = '#141414'; x.font = '900 33px Arial, sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'left';
    x.fillText('\u25B2 CAUTION', 22, 33);
    x.font = '700 16px Arial, sans-serif'; x.textAlign = 'right'; x.fillText('LAM RESEARCH', 496, 33); x.textAlign = 'left';
    // left pictogram box (black hazard pictogram on light box)
    x.fillStyle = '#f7f6f1'; x.fillRect(14, 66, 116, 112); x.strokeStyle = '#161616'; x.lineWidth = 4; x.strokeRect(14, 66, 116, 112);
    x.fillStyle = '#161616'; x.beginPath(); x.moveTo(72, 76); x.lineTo(94, 116); x.lineTo(80, 116); x.lineTo(98, 160); x.lineTo(52, 160); x.lineTo(70, 116); x.lineTo(56, 116); x.closePath(); x.fill();
    // dark text block
    x.fillStyle = '#141414'; x.fillRect(140, 66, 256, 112);
    x.fillStyle = '#f1f0ea'; x.font = '700 15px Arial, sans-serif';
    const lines = ['Hazardous energy inside.', 'Turn OFF and lock out', 'power before servicing.', 'Authorized personnel only.'];
    lines.forEach(function (t, i) { x.fillText(t, 150, 86 + i * 25); });
    hazardTriangle(x, 452, 122, 98, '#f2c51d');
    return tex(c);
  };
  /* centre-top orange WARNING label : orange header + two yellow triangles around a dark text block */
  T.warnDoorTop = function () {
    const c = mk(512, 232), x = c.getContext('2d');
    x.fillStyle = '#f4f3ee'; x.fillRect(0, 0, 512, 232);
    x.strokeStyle = '#161616'; x.lineWidth = 7; x.strokeRect(4, 4, 504, 224);
    x.fillStyle = '#d2541c'; x.fillRect(8, 8, 496, 52);
    x.fillStyle = '#ffffff'; x.font = '900 35px Arial, sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'left';
    x.fillText('\u25B2 WARNING', 22, 35);
    x.font = '700 17px Arial, sans-serif'; x.textAlign = 'right'; x.fillText('LAM RESEARCH', 496, 35); x.textAlign = 'left';
    hazardTriangle(x, 78, 142, 104, '#f2c51d');
    hazardTriangle(x, 434, 142, 104, '#f2c51d');
    x.fillStyle = '#141414'; x.fillRect(150, 72, 212, 144);
    x.fillStyle = '#f1f0ea'; x.font = '700 15px Arial, sans-serif';
    const wl = ['13.56 MHz RF power is', 'present inside this cover.', 'Turn OFF and lock out', 'power before opening.', 'Authorized personnel only.'];
    wl.forEach(function (t, i) { x.fillText(t, 160, 92 + i * 25); });
    return tex(c);
  };
  /* centre-lower compact yellow CAUTION sticker */
  T.cautionDoorLow = function () {
    const c = mk(448, 168), x = c.getContext('2d');
    x.fillStyle = '#f4f3ee'; x.fillRect(0, 0, 448, 168);
    x.strokeStyle = '#161616'; x.lineWidth = 6; x.strokeRect(3, 3, 442, 162);
    x.fillStyle = '#f2c51d'; x.fillRect(8, 8, 432, 46);
    x.fillStyle = '#141414'; x.font = '900 31px Arial, sans-serif'; x.textBaseline = 'middle'; x.fillText('\u25B2 CAUTION', 20, 32);
    x.font = '700 15px Arial, sans-serif'; x.fillStyle = '#1a1a1a';
    x.fillText('Bias RF match \u00B7 high voltage / RF hazard', 20, 76);
    x.font = '600 14px Arial, sans-serif'; x.fillStyle = '#333';
    x.fillText('Turn OFF power and allow capacitors to', 20, 104);
    x.fillText('discharge before opening this hatch.', 20, 128);
    x.fillText('Part 832-038915-101  \u00B7  Lam Kiyo', 20, 150);
    return tex(c);
  };
  /* left-lower white nameplate / service notice */
  T.bmNameplate = function () {
    const c = mk(384, 168), x = c.getContext('2d');
    x.fillStyle = '#eef0ec'; x.fillRect(0, 0, 384, 168);
    x.strokeStyle = '#5d646b'; x.lineWidth = 5; x.strokeRect(3, 3, 378, 162);
    x.fillStyle = '#2c3136'; x.font = '800 19px Arial, sans-serif'; x.textBaseline = 'middle'; x.fillText('BIAS MATCH', 16, 28);
    x.fillStyle = '#4a5158'; x.font = '700 13px Arial, sans-serif';
    x.fillText('P/N 832-038915-101   REV C', 16, 54);
    x.fillRect(16, 70, 352, 2);
    x.fillStyle = '#3a4046'; x.font = '600 12px Arial, sans-serif';
    const nl = ['Vacuum variable capacitor match \u00B7 2 x COMET VVC', 'Water cooled IN / OUT \u00B7 slide-out service drawer', 'Disconnect AC, RF and coolant before service.', 'Only Lam certified personnel may open.'];
    nl.forEach(function (t, i) { x.fillText(t, 16, 88 + i * 20); });
    return tex(c);
  };

  /* ---------- 33. v27 GEN — generation-specific textures ---------- */
  /* early AE Paramount front (Kiyo C / CX) : plain brushed-silver louvre panel,
     black "Paramount" badge, 6 status LEDs + 9-pin D-Sub, AE badge */
  T.paramountEarlyFace = function () {
    const W = 1024, H = 416;
    const c = mk(W, H), x = c.getContext('2d');
    const u = function (v) { return v * W; }, t = function (v) { return v * H; };
    const R = function (x0, t0, x1, t1, rad) { rr(x, u(x0), t(t0), (x1 - x0) * W, (t1 - t0) * H, rad || 0); };
    x.fillStyle = '#aeb3b7'; x.fillRect(0, 0, W, H);
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(255,255,255,0.30)'); g.addColorStop(0.4, 'rgba(255,255,255,0.05)'); g.addColorStop(1, 'rgba(0,0,0,0.24)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 1200; i++) {
      const v = 150 + Math.random() * 50 | 0;
      x.fillStyle = 'rgba(' + v + ',' + (v + 2) + ',' + (v + 4) + ',0.14)';
      x.fillRect(Math.random() * W, Math.random() * H, 30 + Math.random() * 130, 1 + Math.random() * 2);
    }
    x.strokeStyle = 'rgba(40,44,48,0.55)'; x.lineWidth = 5; R(0.008, 0.022, 0.992, 0.978, 20); x.stroke();
    [[0.030, 0.085], [0.970, 0.085], [0.030, 0.915], [0.970, 0.915]].forEach(function (p) {
      x.fillStyle = '#6f757b'; x.beginPath(); x.arc(u(p[0]), t(p[1]), 13, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#2a2d30'; x.beginPath(); x.arc(u(p[0]), t(p[1]), 6, 0, Math.PI * 2); x.fill();
    });
    // 5-row louvre field (left / centre)
    const LX0 = 0.075, LX1 = 0.690, LT0 = 0.110, LT1 = 0.820;
    x.fillStyle = '#83898e'; R(LX0 - 0.010, LT0 - 0.022, LX1 + 0.010, LT1 + 0.022, 70); x.fill();
    x.fillStyle = '#191c1f'; R(LX0, LT0, LX1, LT1, 60); x.fill();
    for (let i = 0; i < 5; i++) {
      const st = LT0 + i * ((LT1 - LT0) / 5), rh = (LT1 - LT0) / 5;
      const gg = x.createLinearGradient(0, t(st + 0.008), 0, t(st + rh * 0.64));
      gg.addColorStop(0, '#ccd1d4'); gg.addColorStop(0.6, '#9ea4a9'); gg.addColorStop(1, '#767d82');
      x.fillStyle = gg; R(LX0 + 0.012, st + rh * 0.10, LX1 - 0.012, st + rh * 0.64, 18); x.fill();
      x.fillStyle = '#0d0f11'; R(LX0 + 0.018, st + rh * 0.64, LX1 - 0.018, st + rh * 0.985, 16); x.fill();
    }
    // black "Paramount" badge (lower-left)
    x.fillStyle = '#101113'; R(0.070, 0.845, 0.335, 0.955, 8); x.fill();
    x.fillStyle = '#e8862a'; x.beginPath(); x.moveTo(u(0.082), t(0.935)); x.lineTo(u(0.094), t(0.865)); x.lineTo(u(0.106), t(0.935)); x.closePath(); x.fill();
    x.fillStyle = '#f2f3f4'; x.font = '800 34px Arial, Helvetica, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle';
    x.fillText('Paramount', u(0.116), t(0.900));
    x.fillStyle = '#e8862a'; x.font = '800 17px Arial, sans-serif'; x.fillText('RF', u(0.310), t(0.935));
    // right black status strip
    x.fillStyle = '#131517'; R(0.715, 0.105, 0.965, 0.955, 16); x.fill();
    x.strokeStyle = '#3c4146'; x.lineWidth = 3; R(0.715, 0.105, 0.965, 0.955, 16); x.stroke();
    ['AC On', 'RF On', 'Interlock', 'Power Limit', 'Over Temp', 'Alarm'].forEach(function (nm, i) {
      const cy = 0.185 + i * 0.082;
      x.fillStyle = '#080a0b'; x.beginPath(); x.arc(u(0.742), t(cy), 12, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#d5d9dc'; x.font = '700 19px Arial, sans-serif'; x.textAlign = 'left'; x.fillText(nm, u(0.762), t(cy + 0.002));
    });
    x.fillStyle = '#c3c8cc'; x.font = '600 17px Arial, sans-serif'; x.textAlign = 'center'; x.fillText('Service', u(0.840), t(0.700));
    x.save(); x.translate(u(0.840), t(0.810)); x.rotate(-Math.PI / 2);
    x.fillStyle = '#0b0d0e'; rr(x, -44, -19, 88, 38, 12); x.fill();
    x.strokeStyle = '#8b9298'; x.lineWidth = 3; rr(x, -36, -12, 72, 24, 10); x.stroke();
    x.restore();
    // AE badge (top-right)
    x.fillStyle = '#9aa0a5'; R(0.800, 0.030, 0.952, 0.095, 7); x.fill();
    x.fillStyle = '#4c5155'; x.font = '900 24px Arial, sans-serif'; x.textAlign = 'center'; x.fillText('AE', u(0.876), t(0.064));
    return tex(c);
  };

  /* Kiyo G · GX top interlock breaker panel (CB11~CB15) — white painted panel,
     labels row, 5 breakers with handles, warning labels, Lam nameplate */
  T.gxBreakerPanel = function () {
    const W = 1024, H = 512;
    const c = mk(W, H), x = c.getContext('2d');
    const u = function (v) { return v * W; }, t = function (v) { return v * H; };
    const R = function (x0, t0, x1, t1, rad) { rr(x, u(x0), t(t0), (x1 - x0) * W, (t1 - t0) * H, rad || 0); };
    x.fillStyle = '#e7e7e2'; x.fillRect(0, 0, W, H);
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(255,255,255,0.35)'); g.addColorStop(0.5, 'rgba(255,255,255,0.02)'); g.addColorStop(1, 'rgba(0,0,0,0.10)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.strokeStyle = 'rgba(60,64,68,0.45)'; x.lineWidth = 4; R(0.006, 0.012, 0.994, 0.988, 14); x.stroke();
    // breaker row zone : 5 columns
    const cols = [['CB11', 'GEN 1'], ['CB12', 'GEN 2'], ['CB13', '208V DC DIST'], ['CB14', 'GEN'], ['CB15', 'DISTRIBUTION']];
    const X0 = 0.115, X1 = 0.905, step = (X1 - X0) / 5;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    // labels row above breakers
    cols.forEach(function (cl, i) {
      const cx = X0 + step * (i + 0.5);
      x.fillStyle = '#1a1c1e'; x.font = '800 24px Arial, sans-serif'; x.fillText(cl[0], u(cx), t(0.115));
      x.fillStyle = '#33373b'; x.font = '700 15px Arial, sans-serif'; x.fillText(cl[1], u(cx), t(0.155));
      x.strokeStyle = '#8a9096'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(u(cx - step * 0.46), t(0.185)); x.lineTo(u(cx + step * 0.46), t(0.185)); x.stroke();
    });
    // breaker body rail
    x.fillStyle = '#c9ccce'; R(X0 - 0.008, 0.215, X1 + 0.008, 0.560, 8); x.fill();
    x.strokeStyle = '#7f868c'; x.lineWidth = 3; R(X0 - 0.008, 0.215, X1 + 0.008, 0.560, 8); x.stroke();
    cols.forEach(function (cl, i) {
      const cx = X0 + step * (i + 0.5);
      const bg = x.createLinearGradient(u(cx - step * 0.42), 0, u(cx + step * 0.42), 0);
      bg.addColorStop(0, '#dfe2e4'); bg.addColorStop(0.5, '#f2f3f4'); bg.addColorStop(1, '#c2c6c9');
      x.fillStyle = bg; R(cx - step * 0.42, 0.240, cx + step * 0.42, 0.535, 6); x.fill();
      x.strokeStyle = '#5f656b'; x.lineWidth = 3; R(cx - step * 0.42, 0.240, cx + step * 0.42, 0.535, 6); x.stroke();
      // blue handle slot
      x.fillStyle = '#1d3a74'; R(cx - step * 0.26, 0.330, cx + step * 0.26, 0.455, 6); x.fill();
      x.fillStyle = '#33589e'; R(cx - step * 0.22, 0.345, cx + step * 0.22, 0.410, 4); x.fill();
      // screws
      x.fillStyle = '#6b7177'; x.beginPath(); x.arc(u(cx - step * 0.34), t(0.285), 4, 0, Math.PI * 2); x.fill();
      x.beginPath(); x.arc(u(cx + step * 0.34), t(0.285), 4, 0, Math.PI * 2); x.fill();
      x.beginPath(); x.arc(u(cx - step * 0.34), t(0.495), 4, 0, Math.PI * 2); x.fill();
      x.beginPath(); x.arc(u(cx + step * 0.34), t(0.495), 4, 0, Math.PI * 2); x.fill();
    });
    // ON / OFF marks at left
    x.fillStyle = '#17191b'; x.font = '800 24px Arial, sans-serif'; x.textAlign = 'center';
    x.fillText('ON', u(0.062), t(0.290)); x.fillText('OFF', u(0.062), t(0.490));
    // AC PWR green rocker
    x.fillStyle = '#d9dcde'; R(0.028, 0.600, 0.098, 0.700, 6); x.fill();
    x.strokeStyle = '#6f757b'; x.lineWidth = 2; R(0.028, 0.600, 0.098, 0.700, 6); x.stroke();
    x.fillStyle = '#2e9a4a'; R(0.042, 0.622, 0.084, 0.678, 4); x.fill();
    x.fillStyle = '#1c1e20'; x.font = '700 13px Arial, sans-serif'; x.fillText('AC PWR', u(0.063), t(0.735));
    // warning labels (left-bottom)
    x.fillStyle = '#f4f3ee'; R(0.130, 0.600, 0.290, 0.690, 4); x.fill();
    x.fillStyle = '#e2571b'; R(0.130, 0.600, 0.290, 0.625, 2); x.fill();
    x.fillStyle = '#151515'; x.font = '800 12px Arial, sans-serif'; x.textAlign = 'left'; x.fillText('WARNING', u(0.142), t(0.613));
    x.font = '600 10px Arial, sans-serif'; x.fillText('Hazardous voltage inside.', u(0.138), t(0.648)); x.fillText('Disconnect 3 sources before service.', u(0.138), t(0.672));
    // INTERLOCKED PANEL notice (yellow)
    x.fillStyle = '#f2c51d'; R(0.305, 0.600, 0.465, 0.690, 4); x.fill();
    x.strokeStyle = '#151515'; x.lineWidth = 2; R(0.305, 0.600, 0.465, 0.690, 4); x.stroke();
    x.fillStyle = '#151515'; x.font = '800 13px Arial, sans-serif'; x.fillText('ATTENTION', u(0.315), t(0.618));
    x.font = '600 10px Arial, sans-serif'; x.fillText('INTERLOCKED PANEL', u(0.315), t(0.646)); x.fillText('Removal will shut off power.', u(0.315), t(0.670));
    // perforated block (centre)
    x.fillStyle = '#34393e';
    for (let j = 0; j < 7; j++) for (let i = 0; i < 12; i++) {
      x.beginPath(); x.arc(u(0.500) + i * 11, t(0.630) + j * 11, 2.6, 0, Math.PI * 2); x.fill();
    }
    // Lam nameplate (bottom-right)
    x.fillStyle = '#f3f4f5'; R(0.690, 0.610, 0.960, 0.955, 5); x.fill();
    x.strokeStyle = '#9aa0a5'; x.lineWidth = 2; R(0.690, 0.610, 0.960, 0.955, 5); x.stroke();
    x.fillStyle = '#1b5aa6'; x.font = '900 26px Arial, sans-serif'; x.textAlign = 'left'; x.fillText('Lam', u(0.712), t(0.655));
    x.fillStyle = '#2b3035'; x.font = '800 16px Arial, sans-serif'; x.fillText('MODEL NO. 2300 KIYO GX', u(0.778), t(0.655));
    x.fillStyle = '#3a4046'; x.font = '600 11px Arial, sans-serif';
    ['YEAR OF MANUFACTURE: 2018', 'SUPPLY CIRCUIT VOLTAGE RATING: 208VAC +/-10%', 'FREQUENCY: 50/60 Hz', 'PM FULL LOAD CURRENT: 25.8 AMP', 'RF FULL LOAD CURRENT: 68.00 AMP', 'MAIN CB CURRENT RATING: 80 AMP'].forEach(function (s, i) {
      x.fillText(s, u(0.706), t(0.720) + i * 22);
    });
    x.fillStyle = '#f2c51d'; x.font = '900 26px Arial, sans-serif'; x.textAlign = 'center'; x.fillText('\u26A1', u(0.545), t(0.830));
    x.fillStyle = '#151515'; x.font = '800 13px Arial, sans-serif'; x.fillText('WARNING', u(0.545), t(0.885));
    x.font = '600 10px Arial, sans-serif'; x.fillText('Can cause severe injury', u(0.545), t(0.915)); x.fillText('Disconnect before service', u(0.545), t(0.938));
    return tex(c);
  };

  /* Kiyo G · GX side wing of the L-shaped interlock panel (CB1~CB5 + vents) */
  T.gxBreakerSide = function () {
    const W = 512, H = 512;
    const c = mk(W, H), x = c.getContext('2d');
    x.fillStyle = '#e7e7e2'; x.fillRect(0, 0, W, H);
    x.strokeStyle = 'rgba(60,64,68,0.45)'; x.lineWidth = 4; x.strokeRect(8, 8, 496, 496);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    const cols = [['CB1', 'TCB SOURCE'], ['CB2', 'TCB REACTIVE'], ['CB3', 'GRID PLATE'], ['CB4', 'MATCHER'], ['CB5', 'GAS VALVE']];
    const X0 = 0.08, X1 = 0.92, step = (X1 - X0) / 5;
    cols.forEach(function (cl, i) {
      const cx = X0 + step * (i + 0.5);
      x.fillStyle = '#1a1c1e'; x.font = '800 17px Arial, sans-serif'; x.fillText(cl[0], cx * W, 66);
      x.fillStyle = '#33373b'; x.font = '600 11px Arial, sans-serif'; x.fillText(cl[1], cx * W, 94);
      const bg = x.createLinearGradient((cx - step * 0.44) * W, 0, (cx + step * 0.44) * W, 0);
      bg.addColorStop(0, '#d5d9dc'); bg.addColorStop(0.5, '#eef0f1'); bg.addColorStop(1, '#bcc1c5');
      x.fillStyle = bg; rr(x, (cx - step * 0.42) * W, 150, step * 0.84 * W, 180, 6); x.fill();
      x.strokeStyle = '#5f656b'; x.lineWidth = 3; rr(x, (cx - step * 0.42) * W, 150, step * 0.84 * W, 180, 6); x.stroke();
      x.fillStyle = '#1d3a74'; rr(x, (cx - step * 0.26) * W, 205, step * 0.52 * W, 66, 6); x.fill();
      x.fillStyle = '#33589e'; rr(x, (cx - step * 0.22) * W, 218, step * 0.44 * W, 34, 4); x.fill();
    });
    x.fillStyle = '#17191b'; x.font = '800 18px Arial, sans-serif'; x.fillText('ON', 26, 190); x.fillText('OFF', 26, 300);
    // perforated holes column
    x.fillStyle = '#34393e';
    for (let j = 0; j < 9; j++) for (let i = 0; i < 10; i++) {
      x.beginPath(); x.arc(150 + i * 22, 380 + j * 13, 3.2, 0, Math.PI * 2); x.fill();
    }
    // yellow notice
    x.fillStyle = '#f2c51d'; rr(x, 330, 366, 150, 66, 4); x.fill();
    x.strokeStyle = '#151515'; x.lineWidth = 2; rr(x, 330, 366, 150, 66, 4); x.stroke();
    x.fillStyle = '#151515'; x.font = '800 15px Arial, sans-serif'; x.fillText('ATTENTION', 405, 386);
    x.font = '600 11px Arial, sans-serif'; x.fillText('INTERLOCKED', 405, 408); x.fillText('PANEL', 405, 424);
    return tex(c);
  };

  /* dense white perforated sheet for the Kiyo F integrated chassis (853-038269-624) */
  T.genPerfHoles = function () {
    return tex(perfCanvas('#e8e8e4', '#2f3439', 2.9, 11.2, '#f7f7f4'), { repeat: [1, 1] });
  };

  /* ---------- v35 : Kiyo E wheeled GEN cart intake grille (field photo 1000012872) ----------
     tall dark rectangular louver grille : deep black well, horizontal dark louver
     slats with a thin top highlight, fine protective mesh raster and a deep
     inner shadow at the bottom of the well.  Drawn 384 x 768 (1 : 2). */
  T.genCartGrille = function () {
    const W = 384, H = 768, c = mk(W, H), x = c.getContext('2d');
    x.fillStyle = '#090b0d'; x.fillRect(0, 0, W, H);
    const vg = x.createLinearGradient(0, 0, 0, H);
    vg.addColorStop(0, 'rgba(40,46,52,0.55)'); vg.addColorStop(0.18, 'rgba(16,19,22,0.2)');
    vg.addColorStop(0.72, 'rgba(0,0,0,0.15)'); vg.addColorStop(1, 'rgba(0,0,0,0.6)');
    x.fillStyle = vg; x.fillRect(0, 0, W, H);
    // horizontal louver slats (14 rows) with dark gap + top edge highlight
    const rows = 14, rh = H / rows;
    for (let i = 0; i < rows; i++) {
      const y0 = i * rh;
      const g = x.createLinearGradient(0, y0, 0, y0 + rh);
      g.addColorStop(0.00, '#050607');
      g.addColorStop(0.16, '#12161a');
      g.addColorStop(0.42, '#2a3138');
      g.addColorStop(0.62, '#1a2026');
      g.addColorStop(0.80, '#0c0f12');
      g.addColorStop(1.00, '#040506');
      x.fillStyle = g; x.fillRect(10, y0 + 1, W - 20, rh - 2);
      x.fillStyle = 'rgba(120,132,142,0.22)'; x.fillRect(16, y0 + rh * 0.40, W - 32, 2.2);
    }
    // inner shadow along the left / right / top edges of the well
    const lg = x.createLinearGradient(0, 0, 44, 0); lg.addColorStop(0, 'rgba(0,0,0,0.92)'); lg.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = lg; x.fillRect(0, 0, 44, H);
    const rg = x.createLinearGradient(W - 44, 0, W, 0); rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(0,0,0,0.92)');
    x.fillStyle = rg; x.fillRect(W - 44, 0, 44, H);
    const tg = x.createLinearGradient(0, 0, 0, 40); tg.addColorStop(0, 'rgba(0,0,0,0.95)'); tg.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = tg; x.fillRect(0, 0, W, 40);
    // fine protective wire-mesh raster over the slats
    x.strokeStyle = 'rgba(150,160,170,0.10)'; x.lineWidth = 1;
    for (let i = 0; i <= 26; i++) { x.beginPath(); x.moveTo(i * (W / 26), 0); x.lineTo(i * (W / 26), H); x.stroke(); }
    for (let j = 0; j <= 52; j++) { x.beginPath(); x.moveTo(0, j * (H / 52)); x.lineTo(W, j * (H / 52)); x.stroke(); }
    // center vertical mullion bar behind the mesh
    x.fillStyle = 'rgba(0,0,0,0.55)'; x.fillRect(W / 2 - 5, 0, 10, H);
    // dust / patina at the bottom corner
    x.fillStyle = 'rgba(150,148,138,0.05)';
    for (let i = 0; i < 160; i++) x.fillRect(Math.random() * W, H - Math.random() * 140, 2 + Math.random() * 26, 1.5);
    return tex(c);
  };

  /* ---------- v35 : AE generator front-panel status LCD strips ----------
     dark teal backlit LCD with bright phosphor text (two lines), frame dots. */
  function genLcd(line1, line2, ledOn) {
    const W = 384, H = 96, c = mk(W, H), x = c.getContext('2d');
    x.fillStyle = '#0a1512'; x.fillRect(0, 0, W, H);
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(80,200,150,0.16)'); g.addColorStop(0.5, 'rgba(20,60,45,0.05)'); g.addColorStop(1, 'rgba(0,0,0,0.35)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.strokeStyle = 'rgba(150,220,195,0.35)'; x.lineWidth = 3; x.strokeRect(4, 4, W - 8, H - 8);
    x.fillStyle = '#7ef2c6'; x.textBaseline = 'middle'; x.textAlign = 'left';
    x.font = '700 25px "Courier New", monospace'; x.fillText(line1, 14, 28);
    x.fillStyle = '#5cd3aa'; x.font = '600 20px "Courier New", monospace'; x.fillText(line2, 14, 68);
    // small bargraph (top-right)
    for (let i = 0; i < 6; i++) {
      x.fillStyle = i < 4 ? (ledOn ? '#5be0a0' : '#2a4a3c') : '#1d3a30';
      x.fillRect(W - 78 + i * 11, 16, 7, 16);
    }
    return tex(c);
  }
  T.genLcdApex = function () { return genLcd('APEX 1513  RF ON', '1500 W  13.56 MHz', true); };
  T.genLcdParamount = function () { return genLcd('PARAMOUNT 3013', '3.0 kW  13.56 MHz', true); };
  T.genLcdEarly = function () { return genLcd('PARAMOUNT  RF ON', '13.56 MHz  208 V', true); };

  /* ==================================================================
     v36 — clean hardware-free generator panel graphics (text & stickers
     only; every connector / breaker / LED / louver is real 3D geometry in
     gen.js) + Kiyo E honeycomb intake mesh.
     ================================================================== */
  T.apexFaceV36 = function () {
    const W = 1280, H = 512;
    const c = mk(W, H), x = c.getContext('2d');
    const u = function (v) { return v * W; }, t = function (v) { return v * H; };
    const R = function (x0, t0, x1, t1, rad) { rr(x, u(x0), t(t0), (x1 - x0) * W, (t1 - t0) * H, rad || 0); };
    // charcoal anodised aluminium with fine vertical brushed grain
    x.fillStyle = '#2d3135'; x.fillRect(0, 0, W, H);
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(0.45, 'rgba(255,255,255,0.015)'); g.addColorStop(1, 'rgba(0,0,0,0.26)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 2200; i++) {
      const v = 48 + Math.random() * 26 | 0;
      x.fillStyle = 'rgba(' + v + ',' + (v + 3) + ',' + (v + 6) + ',0.16)';
      x.fillRect(Math.random() * W, Math.random() * H, 1 + Math.random() * 2, 18 + Math.random() * 120);
    }
    // pressed perimeter seam groove (thin, crisp)
    x.strokeStyle = 'rgba(10,12,14,0.85)'; x.lineWidth = 3; R(0.008, 0.020, 0.992, 0.980, 10); x.stroke();
    x.strokeStyle = 'rgba(170,178,186,0.14)'; x.lineWidth = 1.5; R(0.011, 0.028, 0.989, 0.972, 8); x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'middle';
    // CE mark + "Input"
    x.strokeStyle = 'rgba(200,206,212,0.55)'; x.lineWidth = 3; R(0.135, 0.045, 0.197, 0.120, 5); x.stroke();
    x.fillStyle = 'rgba(205,211,217,0.80)'; x.font = '700 26px Arial, sans-serif'; x.fillText('CE', u(0.166), t(0.085));
    x.fillStyle = '#c9cfd4'; x.font = '600 20px Arial, sans-serif'; x.fillText('Input', u(0.166), t(0.170));
    // Apex 1513 logo plate (painted onto panel, thin)
    x.fillStyle = '#0e1012'; R(0.245, 0.022, 0.492, 0.125, 8); x.fill();
    x.strokeStyle = 'rgba(140,148,156,0.45)'; x.lineWidth = 2; R(0.245, 0.022, 0.492, 0.125, 8); x.stroke();
    x.fillStyle = '#d3272e'; x.beginPath(); x.moveTo(u(0.258), t(0.108)); x.lineTo(u(0.276), t(0.040)); x.lineTo(u(0.290), t(0.108)); x.closePath(); x.fill();
    x.fillStyle = '#0e1012'; x.beginPath(); x.moveTo(u(0.265), t(0.098)); x.lineTo(u(0.276), t(0.056)); x.lineTo(u(0.285), t(0.098)); x.closePath(); x.fill();
    x.textAlign = 'left'; x.fillStyle = '#e8ebee'; x.font = '900 44px Arial, Helvetica, sans-serif';
    x.fillText('Apex', u(0.281), t(0.078));
    x.fillStyle = '#e0362f'; x.fillText('1513', u(0.384), t(0.078));
    x.textAlign = 'center';
    // breaker ON / OFF marks (text only — 3D breaker body sits over them)
    [0.305, 0.388, 0.471].forEach(function (cx) {
      x.fillStyle = '#b9c0c6'; x.font = '700 13px Arial, sans-serif';
      x.fillText('ON', u(cx), t(0.470)); x.fillText('OFF', u(cx), t(0.545));
    });
    // 208 V + ratings + Water Control
    x.textAlign = 'left';
    x.fillStyle = '#e3e7ea'; x.font = '700 40px Arial, sans-serif'; x.fillText('208 V', u(0.283), t(0.588));
    x.fillStyle = '#c8ced3'; x.font = '600 17px Arial, sans-serif';
    x.fillText('1.5 kW', u(0.408), t(0.558)); x.fillText('13.56 MHz', u(0.408), t(0.590)); x.fillText('200-240 V~', u(0.408), t(0.622));
    x.fillStyle = '#d3d8dc'; x.font = '600 22px Arial, sans-serif'; x.fillText('Water Control', u(0.283), t(0.676));
    x.fillStyle = '#cfd4d8'; x.font = '600 17px Arial, sans-serif'; x.fillText('3.0 A Max', u(0.326), t(0.762));
    x.strokeStyle = '#dfe3e6'; x.lineWidth = 4; x.lineJoin = 'round';
    x.beginPath(); x.moveTo(u(0.262), t(0.700)); x.lineTo(u(0.310), t(0.812)); x.lineTo(u(0.214), t(0.812)); x.closePath(); x.stroke();
    x.fillStyle = '#dfe3e6'; x.font = '900 28px Arial, sans-serif'; x.textAlign = 'center'; x.fillText('!', u(0.262), t(0.775));
    // Max Pressure label (white sticker)
    x.fillStyle = '#e9e7df'; R(0.070, 0.912, 0.238, 0.965, 4); x.fill();
    x.strokeStyle = '#1b1b1b'; x.lineWidth = 2; R(0.070, 0.912, 0.238, 0.965, 4); x.stroke();
    x.fillStyle = '#151515'; x.font = '700 13px Arial, sans-serif'; x.textAlign = 'center';
    x.fillText('Max Pressure', u(0.154), t(0.930)); x.fillText('80 psi (345 kPa)', u(0.154), t(0.951));
    // User / CEX / Host labels
    x.save(); x.translate(u(0.594), t(0.430)); x.rotate(-Math.PI / 2); x.fillStyle = '#cfd4d8'; x.font = '600 19px Arial, sans-serif'; x.textAlign = 'center'; x.fillText('User', 0, 0); x.restore();
    [[0.106, 'In'], [0.224, 'Out']].forEach(function (p) {
      x.fillStyle = '#cfd4d8'; x.font = '600 18px Arial, sans-serif'; x.textAlign = 'right'; x.fillText(p[1], u(0.612), t(p[0]));
    });
    x.textAlign = 'right'; x.fillStyle = '#d3d8dc'; x.font = '700 21px Arial, sans-serif'; x.fillText('CEX', u(0.612), t(0.168));
    // calibration stickers
    function calSticker(x0, t0, x1, t1, rows) {
      x.fillStyle = '#e7e7e2'; R(x0, t0, x1, t1, 6); x.fill();
      x.fillStyle = '#55595d';
      for (let i = 0; i < rows; i++) { const yy = t(t0 + 0.018) + i * ((t1 - t0) * H - 22) / rows; x.fillRect(u(x0 + 0.13), yy, (x1 - x0 - 0.27) * W, 2.4); }
    }
    calSticker(0.696, 0.100, 0.733, 0.452, 15); calSticker(0.740, 0.108, 0.777, 0.452, 15);
    // BIAS RF GEN A45 sticker
    x.fillStyle = '#f1f0ea'; R(0.672, 0.485, 0.766, 0.625, 6); x.fill();
    x.strokeStyle = '#1c1c1c'; x.lineWidth = 2; R(0.672, 0.485, 0.766, 0.625, 6); x.stroke();
    x.fillStyle = '#d3272e'; x.font = '900 18px Arial, sans-serif'; x.textAlign = 'left'; x.fillText('AE', u(0.684), t(0.514));
    x.fillStyle = '#161616'; x.font = '800 21px Arial, sans-serif';
    x.fillText('BIAS', u(0.697), t(0.545)); x.fillText('RF GEN', u(0.684), t(0.575)); x.fillText('A45', u(0.697), t(0.605));
    // LED labels (lenses are 3D)
    ['AC On', 'RF On', 'Interlock', 'Power Limit', 'Overtemp', 'Alarm'].forEach(function (nm, i) {
      const cy = 0.095 + i * 0.060;
      x.fillStyle = '#dfe3e6'; x.font = '700 19px Arial, sans-serif'; x.textAlign = 'left'; x.fillText(nm, u(0.848), t(cy + 0.001));
    });
    x.save(); x.translate(u(0.828), t(0.550)); x.rotate(-Math.PI / 2); x.fillStyle = '#cfd4d8'; x.font = '600 19px Arial, sans-serif'; x.textAlign = 'center'; x.fillText('Host', 0, 0); x.restore();
    // earth symbol
    x.strokeStyle = '#e8ebee'; x.lineWidth = 3;
    x.beginPath(); x.moveTo(u(0.660), t(0.858)); x.lineTo(u(0.660), t(0.895)); x.moveTo(u(0.640), t(0.900)); x.lineTo(u(0.680), t(0.900));
    x.moveTo(u(0.648), t(0.920)); x.lineTo(u(0.672), t(0.920)); x.moveTo(u(0.656), t(0.940)); x.lineTo(u(0.664), t(0.940)); x.stroke();
    return tex(c);
  };

  T.paramountFaceV36 = function () {
    const W = 1280, H = 512;
    const c = mk(W, H), x = c.getContext('2d');
    const u = function (v) { return v * W; }, t = function (v) { return v * H; };
    const R = function (x0, t0, x1, t1, rad) { rr(x, u(x0), t(t0), (x1 - x0) * W, (t1 - t0) * H, rad || 0); };
    // brushed silver-grey painted sheet metal (fine horizontal grain)
    x.fillStyle = '#b9bec2'; x.fillRect(0, 0, W, H);
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(255,255,255,0.30)'); g.addColorStop(0.35, 'rgba(255,255,255,0.05)'); g.addColorStop(1, 'rgba(0,0,0,0.20)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 2200; i++) {
      const v = 150 + Math.random() * 50 | 0;
      x.fillStyle = 'rgba(' + v + ',' + (v + 2) + ',' + (v + 4) + ',0.12)';
      x.fillRect(Math.random() * W, Math.random() * H, 20 + Math.random() * 120, 1 + Math.random() * 1.6);
    }
    x.strokeStyle = 'rgba(40,44,48,0.50)'; x.lineWidth = 3; R(0.006, 0.016, 0.994, 0.984, 14); x.stroke();
    x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 1.5; R(0.010, 0.026, 0.990, 0.974, 10); x.stroke();
    // louvre well dark backdrop (3D slats + frame sit over this)
    x.fillStyle = '#0d0f11'; R(0.235, 0.090, 0.800, 0.970, 52); x.fill();
    // right black status strip (text labels only; LEDs & D-Sub are 3D)
    x.fillStyle = '#131517'; R(0.806, 0.115, 0.968, 0.965, 14); x.fill();
    x.strokeStyle = '#3c4146'; x.lineWidth = 2; R(0.806, 0.115, 0.968, 0.965, 14); x.stroke();
    x.textBaseline = 'middle';
    ['AC On', 'RF On', 'Interlock', 'Power Limit', 'Over Temp', 'Alarm'].forEach(function (nm, i) {
      const cy = 0.205 + i * 0.088;
      x.fillStyle = '#d5d9dc'; x.font = '700 19px Arial, sans-serif'; x.textAlign = 'left';
      x.fillText(nm, u(0.852), t(cy + 0.003));
    });
    x.fillStyle = '#c3c8cc'; x.font = '600 17px Arial, sans-serif'; x.textAlign = 'center';
    x.fillText('Service', u(0.888), t(0.742));
    // QR / barcode sticker (left column, bottom)
    x.fillStyle = '#f1f1ee'; R(0.038, 0.640, 0.094, 0.940, 5); x.fill();
    x.fillStyle = '#16181a';
    (function () {
      const qx = u(0.046), qy = t(0.660), cell = 9;
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if ((i * 5 + j * 3 + i * j) % 3 !== 0) x.fillRect(qx + i * cell, qy + j * cell, cell - 1.5, cell - 1.5);
      for (let i = 0; i < 3; i++) { x.fillRect(qx, qy + 60 + i * 8, 20, 5); x.fillRect(qx + 30, qy + 60 + i * 8, 24, 5); }
      for (let i = 0; i < 16; i++) x.fillRect(qx, qy + 92 + i * 8, 40 + ((i * 7) % 3) * 8, 3);
      x.fillStyle = '#16181a'; x.fillRect(u(0.086), t(0.640), u(0.006), t(0.300));
    })();
    // AE badge (top-right)
    x.fillStyle = '#9aa0a5'; R(0.840, 0.028, 0.958, 0.100, 6); x.fill();
    x.strokeStyle = '#6e7479'; x.lineWidth = 2; R(0.846, 0.040, 0.952, 0.088, 4); x.stroke();
    x.fillStyle = '#4c5155'; x.font = '900 24px Arial, sans-serif'; x.textAlign = 'center'; x.fillText('AE', u(0.899), t(0.066));
    return tex(c);
  };

  T.paramountEarlyFaceV36 = function () {
    const W = 1024, H = 416;
    const c = mk(W, H), x = c.getContext('2d');
    const u = function (v) { return v * W; }, t = function (v) { return v * H; };
    const R = function (x0, t0, x1, t1, rad) { rr(x, u(x0), t(t0), (x1 - x0) * W, (t1 - t0) * H, rad || 0); };
    x.fillStyle = '#b1b6ba'; x.fillRect(0, 0, W, H);
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(255,255,255,0.28)'); g.addColorStop(0.4, 'rgba(255,255,255,0.05)'); g.addColorStop(1, 'rgba(0,0,0,0.22)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 1600; i++) {
      const v = 150 + Math.random() * 50 | 0;
      x.fillStyle = 'rgba(' + v + ',' + (v + 2) + ',' + (v + 4) + ',0.12)';
      x.fillRect(Math.random() * W, Math.random() * H, 26 + Math.random() * 120, 1 + Math.random() * 1.6);
    }
    x.strokeStyle = 'rgba(40,44,48,0.50)'; x.lineWidth = 3; R(0.006, 0.018, 0.994, 0.982, 14); x.stroke();
    // louvre well dark backdrop
    x.fillStyle = '#0e1012'; R(0.062, 0.095, 0.700, 0.735, 40); x.fill();
    // right black status strip (labels only)
    x.fillStyle = '#131517'; R(0.715, 0.105, 0.965, 0.955, 12); x.fill();
    x.strokeStyle = '#3c4146'; x.lineWidth = 2; R(0.715, 0.105, 0.965, 0.955, 12); x.stroke();
    x.textBaseline = 'middle';
    ['AC On', 'RF On', 'Interlock', 'Power Limit', 'Over Temp', 'Alarm'].forEach(function (nm, i) {
      const cy = 0.185 + i * 0.082;
      x.fillStyle = '#d5d9dc'; x.font = '700 16px Arial, sans-serif'; x.textAlign = 'left'; x.fillText(nm, u(0.764), t(cy + 0.002));
    });
    x.fillStyle = '#c3c8cc'; x.font = '600 15px Arial, sans-serif'; x.textAlign = 'center'; x.fillText('Service', u(0.840), t(0.700));
    // AE badge
    x.fillStyle = '#9aa0a5'; R(0.800, 0.030, 0.952, 0.095, 6); x.fill();
    x.fillStyle = '#4c5155'; x.font = '900 22px Arial, sans-serif'; x.textAlign = 'center'; x.fillText('AE', u(0.876), t(0.064));
    return tex(c);
  };

  T.paramountDeckV36 = function () {
    const W = 1024, H = 768;
    const c = mk(W, H), x = c.getContext('2d');
    const u = function (v) { return v * W; }, t = function (v) { return v * H; };
    x.fillStyle = '#25292d'; x.fillRect(0, 0, W, H);
    const g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, 'rgba(255,255,255,0.08)'); g.addColorStop(0.5, 'rgba(255,255,255,0.01)'); g.addColorStop(1, 'rgba(0,0,0,0.20)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    // fine perforation field
    x.fillStyle = 'rgba(7,9,11,0.85)';
    for (let j = 0; j < 46; j++) for (let i = 0; i < 61; i++) {
      const cx = 6 + i * 17 + (j % 2 ? 8.5 : 0), cy = 6 + j * 17;
      x.beginPath(); x.arc(cx, cy, 3.4, 0, Math.PI * 2); x.fill();
    }
    x.strokeStyle = 'rgba(8,10,12,0.9)'; x.lineWidth = 4; x.strokeRect(10, 10, W - 20, H - 20);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#dfe4e8'; x.font = '700 20px Arial, sans-serif';
    x.fillText('AC INPUT  208 V  3~  50/60 Hz', u(0.172), t(0.200));
    x.fillText('RF OUTPUT  13.56 MHz', u(0.480), t(0.200));
    x.fillText('WATER  OUT / IN', u(0.735), t(0.200));
    x.fillText('USER I/O  25P', u(0.190), t(0.720));
    x.fillText('CEX / SYNC', u(0.265), t(0.030));
    x.fillText('CFG', u(0.640), t(0.030));
    x.fillText('HOST 9P', u(0.870), t(0.030));
    x.fillStyle = '#c9d0d6'; x.font = '600 16px Arial, sans-serif';
    x.fillText('OUT', u(0.670), t(0.560)); x.fillText('IN', u(0.800), t(0.560));
    x.fillText('PE', u(0.520), t(0.955));
    x.fillStyle = '#f0c23a'; x.font = '700 15px Arial, sans-serif';
    x.fillText('208 VAC 3-PHASE  13.2 A/PH', u(0.172), t(0.620));
    x.fillStyle = '#d5dade'; x.font = '600 15px Arial, sans-serif';
    x.fillText('AC IN', u(0.172), t(0.555)); x.fillText('N-TYPE', u(0.480), t(0.560)); x.fillText('MAINS EARTH', u(0.520), t(0.745));
    return tex(c);
  };

  /* dense dark honeycomb intake mesh for the Kiyo E cart cut-outs */
  T.genHoneycomb = function () {
    const S = 256, c = mk(S, S), x = c.getContext('2d');
    x.fillStyle = '#050709'; x.fillRect(0, 0, S, S);
    const R = 7.2, dx = R * 1.7320508, dy = R * 1.5;
    x.strokeStyle = 'rgba(96,108,118,0.62)'; x.lineWidth = 1.7;
    for (let row = -1; row < 26; row++) {
      for (let col = -1; col < 24; col++) {
        const cx = col * dx + (row % 2 ? dx / 2 : 0), cy = row * dy;
        x.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = Math.PI / 6 + k * Math.PI / 3;
          const px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R;
          if (k === 0) x.moveTo(px, py); else x.lineTo(px, py);
        }
        x.closePath(); x.stroke();
      }
    }
    // faint inner shading for depth
    const g = x.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0, 'rgba(0,0,0,0.10)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.28)');
    x.fillStyle = g; x.fillRect(0, 0, S, S);
    return tex(c, { repeat: [1, 1] });
  };

  /* transparent honeycomb wire-mesh overlay (fan silhouettes show through) */
  T.genHoneycombA = function () {
    const S = 256, c = mk(S, S), x = c.getContext('2d');
    x.clearRect(0, 0, S, S);
    const R = 7.2, dx = R * 1.7320508, dy = R * 1.5;
    x.strokeStyle = 'rgba(84,95,104,0.58)'; x.lineWidth = 1.8;
    for (let row = -1; row < 26; row++) {
      for (let col = -1; col < 24; col++) {
        const cx = col * dx + (row % 2 ? dx / 2 : 0), cy = row * dy;
        x.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = Math.PI / 6 + k * Math.PI / 3;
          const px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R;
          if (k === 0) x.moveTo(px, py); else x.lineTo(px, py);
        }
        x.closePath(); x.stroke();
      }
    }
    return tex(c, { repeat: [1, 1] });
  };


  /* VAT TGV opening indicator window scale (vertical : 100 at top, 0 at bottom, ticks) */
  T.tgvScale = function () {
    const W = 128, H = 320, c = mk(W, H), x = c.getContext('2d');
    x.fillStyle = '#101315'; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#2c3136'; x.lineWidth = 4; x.strokeRect(2, 2, W - 4, H - 4);
    x.strokeStyle = '#cfd4d8'; x.fillStyle = '#cfd4d8';
    for (let i = 0; i <= 20; i++) {
      const y = 246 - i * 9.6;
      const long = i % 5 === 0;
      x.lineWidth = long ? 3 : 1.6;
      x.beginPath(); x.moveTo(10, y); x.lineTo(long ? 46 : 30, y); x.stroke();
    }
    x.save(); x.translate(78, 150); x.rotate(-Math.PI / 2);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '800 26px Arial, sans-serif'; x.fillText('OPEN %', 0, 0);
    x.restore();
    x.font = '800 20px Arial, sans-serif'; x.textAlign = 'center';
    x.fillText('100', 78, 246); x.fillText('0', 86, 51);
    // yellow pointer sitting near 20% opening
    x.fillStyle = '#f2c21c';
    x.beginPath(); x.moveTo(40, 246 - 4 * 9.6 - 9); x.lineTo(62, 246 - 4 * 9.6 - 4); x.lineTo(62, 246 - 4 * 9.6 + 4); x.lineTo(40, 246 - 4 * 9.6 + 9); x.closePath(); x.fill();
    return tex(c);
  };

  /* ================= 40. v37 : TMP · TGV · MKS heater jacket ================= */
  /* orange/terracotta silicone-coated glass-cloth MKS heater jacket (woven cloth + stitching) */
  T.heaterJacket = function () {
    const W = 512, H = 512, c = mk(W, H), x = c.getContext('2d');
    x.fillStyle = '#a94e2c'; x.fillRect(0, 0, W, H);
    // woven cloth: fine cross-hatch
    for (let i = 0; i < H; i += 6) {
      x.fillStyle = 'rgba(64,20,8,0.20)'; x.fillRect(0, i, W, 2);
      x.fillStyle = 'rgba(255,176,128,0.12)'; x.fillRect(0, i + 2, W, 1);
    }
    for (let j = 0; j < W; j += 6) {
      x.fillStyle = 'rgba(64,20,8,0.13)'; x.fillRect(j, 0, 2, H);
    }
    // silicone rubber speckle grain
    for (let i = 0; i < 5600; i++) {
      const v = Math.random();
      x.fillStyle = v > 0.5 ? 'rgba(255,196,156,0.07)' : 'rgba(54,16,4,0.09)';
      x.fillRect(Math.random() * W, Math.random() * H, 2, 2);
    }
    // stitched seams (two vertical seam rows + top/bottom hems)
    x.strokeStyle = 'rgba(240,202,176,0.62)'; x.lineWidth = 2.4; x.setLineDash([11, 7]);
    [74, 438].forEach(function (px) { x.beginPath(); x.moveTo(px, 10); x.lineTo(px, H - 10); x.stroke(); });
    x.beginPath(); x.moveTo(8, 28); x.lineTo(W - 8, 28); x.stroke();
    x.beginPath(); x.moveTo(8, H - 24); x.lineTo(W - 8, H - 24); x.stroke();
    x.setLineDash([]);
    // darker slit for the hook-and-loop flap
    const g = x.createLinearGradient(58, 0, 116, 0);
    g.addColorStop(0, 'rgba(46,14,4,0)'); g.addColorStop(0.5, 'rgba(46,14,4,0.42)'); g.addColorStop(1, 'rgba(46,14,4,0)');
    x.fillStyle = g; x.fillRect(58, 0, 58, H);
    // subtle heat discoloration bands
    const g2 = x.createLinearGradient(0, 0, 0, H);
    g2.addColorStop(0, 'rgba(255,210,150,0.10)'); g2.addColorStop(0.5, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,0.16)');
    x.fillStyle = g2; x.fillRect(0, 0, W, H);
    return tex(c, { repeat: [1, 1] });
  };
  /* white MKS heater part label (part # 9515-0302 · HTR1,5, LAM 678-901128-001) */
  T.heaterLabel = function () {
    const W = 512, H = 256, c = mk(W, H), x = c.getContext('2d');
    x.fillStyle = '#f3f2ee'; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#1b1b1b'; x.lineWidth = 5; x.strokeRect(5, 5, W - 10, H - 10);
    x.fillStyle = '#161616'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '800 34px Arial, sans-serif';
    x.fillText('PART # 9515-0302', W / 2, 42);
    // barcode
    let bx = 96; const by = 66, bh = 42;
    for (let i = 0; i < 46; i++) { const w = 1 + ((i * 7 + 3) % 4); x.fillRect(bx, by, w, bh); bx += w + 2 + ((i * 3) % 3); if (bx > W - 96) break; }
    x.font = '700 26px Arial, sans-serif';
    x.fillText('SN: 1537C3751016', W / 2, 132);
    x.font = '700 30px Arial, sans-serif';
    x.fillText('HTR1,5, LAM 678-901128-001', W / 2, 176);
    x.font = '600 22px Arial, sans-serif';
    x.fillText('MKS · Silicone Heater Jacket · 120 V', W / 2, 216);
    return tex(c);
  };
  /* Edwards STP-iXA3306C integrated controller front connector panel (black panel on red housing)
     v40: slimmer 1024×168 layout (6.1:1) for the 0.075 m-tall controller — text kept at
     undistorted aspect (decal 0.360 × 0.0591 m), elements re-banded to fit. */
  /* Edwards STP-iXA3306C integrated controller front panel (black recessed panels on the red housing)
     v42: redrawn from the real PROVAC STP-iXA3306C photo — left panel (MAIN POWER rocker · X1 AC inlet ·
     X3 connector) and right panel (K1 REMOTE 25p D-Sub · POWER FAILURE DETECTION LEDs ×3 · K4 COM2 /
     K5 COM1 9p D-Sub · E1 STP-LINK / X4 OPTION round connectors). Single 1024×168 strip mapped to the
     recessed panel (0.324 × 0.0532 m, 6.1:1, text kept undistorted); the red gap between the panels is
     the controller red showing through, as in the photo. */
  T.tmpPanel = function () {
    const W = 1024, H = 168, c = mk(W, H), x = c.getContext('2d');
    x.fillStyle = '#8d221c'; x.fillRect(0, 0, W, H);
    function panel(x0, x1) {
      x.fillStyle = '#141619'; rr(x, x0, 6, x1 - x0, H - 12, 10); x.fill();
      x.strokeStyle = '#2a2e33'; x.lineWidth = 3; rr(x, x0 + 2, 8, x1 - x0 - 4, H - 16, 9); x.stroke();
    }
    panel(4, 396); panel(438, 1020);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    // ---- left panel : MAIN POWER switch · X1 AC inlet · X3 connector ----
    x.fillStyle = '#c7ccd1'; x.font = '700 15px Arial, sans-serif';
    x.fillText('MAIN POWER', 90, 24); x.fillText('X1 AC POWER', 200, 24); x.fillText('X3', 320, 24);
    x.fillStyle = '#0a0b0d';
    rr(x, 60, 56, 60, 58, 8); x.fill();
    rr(x, 160, 62, 80, 44, 6); x.fill();
    x.beginPath(); x.arc(320, 84, 24, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#9aa1a8'; x.font = '600 11px Arial, sans-serif';
    x.fillText('ON / OFF', 90, 152); x.fillText('AC 200-240 V', 200, 152); x.fillText('X3 CONNECTOR', 320, 152);
    // ---- right panel : K1 REMOTE · POWER FAILURE DETECTION · K4/K5 · E1/X4 ----
    x.fillStyle = '#c7ccd1'; x.font = '700 15px Arial, sans-serif';
    x.fillText('K1 REMOTE', 590, 20);
    x.fillText('K4 COM2', 545, 88); x.fillText('K5 COM1', 680, 88);
    x.font = '700 12px Arial, sans-serif'; x.fillText('POWER FAILURE DETECTION', 818, 20);
    x.font = '700 14px Arial, sans-serif';
    x.fillText('E1 STP-LINK', 815, 80); x.fillText('X4 OPTION', 935, 80);
    x.fillStyle = '#0a0b0d';
    rr(x, 502, 34, 176, 50, 10); x.fill();
    rr(x, 500, 102, 90, 34, 8); x.fill();
    rr(x, 635, 102, 90, 34, 8); x.fill();
    x.beginPath(); x.arc(815, 126, 34, 0, Math.PI * 2); x.fill();
    x.beginPath(); x.arc(935, 126, 36, 0, Math.PI * 2); x.fill();
    // small legend strip under the COM ports
    x.fillStyle = '#9aa1a8'; x.font = '600 11px Arial, sans-serif';
    x.fillText('RS232C', 545, 150); x.fillText('RS232C', 680, 150);
    x.fillText('SYNC', 766, 150); x.fillText('TRIG', 800, 150);
    return tex(c);
  };
  /* v42: wide HOT SURFACE warning label on the bolted bracket of the Edwards STP-iXA3306C lower skirt.
     Real label: left black block (red header 高温注意 + Japanese caution text) · centre yellow
     hot-surface triangle on white · right black block (red header WARNING + 'Hot Surface / Can burn
     hands / Do not touch'). 1024×256 (4:1) mapped to 0.150 × 0.0375 m. */
  T.tmpHotLabel = function () {
    const W = 1024, H = 256, c = mk(W, H), x = c.getContext('2d');
    x.fillStyle = '#e9e8e2'; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#202224'; x.lineWidth = 6; x.strokeRect(3, 3, W - 6, H - 6);
    // ---- left : Japanese caution block ----
    x.fillStyle = '#b3221b'; x.fillRect(10, 10, 258, 44);
    x.fillStyle = '#ffffff'; x.font = '900 30px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('\u9AD8\u6E29\u6CE8\u610F', 139, 33);
    x.fillStyle = '#141619'; x.fillRect(10, 58, 258, 188);
    x.fillStyle = '#f2f1ec'; x.textAlign = 'left'; x.font = '800 30px Arial, sans-serif';
    x.fillText('\u9AD8\u6E29\u90E8', 26, 88);
    x.font = '700 23px Arial, sans-serif';
    x.fillText('\u3084\u3051\u3069\u306B\u6CE8\u610F', 26, 132);
    x.fillText('\u89E6\u3089\u306A\u3044\u3067\u4E0B\u3055\u3044', 26, 168);
    x.fillStyle = '#e2571b'; x.fillRect(26, 196, 226, 34);
    x.fillStyle = '#ffffff'; x.font = '700 21px Arial, sans-serif';
    x.textAlign = 'center';
    x.fillText('HOT SURFACE', 139, 214);
    // ---- centre : yellow hot-surface triangle on white ----
    x.fillStyle = '#f4f2ec'; x.fillRect(276, 10, 470, 236);
    x.strokeStyle = '#202224'; x.lineWidth = 5; x.strokeRect(276, 10, 470, 236);
    // triangle outline (rounded black border + yellow fill)
    x.save();
    x.beginPath(); x.moveTo(511, 34); x.lineTo(676, 214); x.lineTo(346, 214); x.closePath();
    x.fillStyle = '#f5c518'; x.fill(); x.lineWidth = 12; x.lineJoin = 'round'; x.strokeStyle = '#141619'; x.stroke();
    // steam waves over a hot surface bar
    x.strokeStyle = '#141619'; x.lineWidth = 10; x.lineCap = 'round';
    [462, 511, 560].forEach(function (sx) {
      x.beginPath(); x.moveTo(sx, 176); x.bezierCurveTo(sx - 14, 160, sx + 14, 148, sx, 130); x.stroke();
    });
    x.beginPath(); x.moveTo(422, 190); x.lineTo(600, 190); x.stroke();
    x.restore();
    // ---- right : English WARNING block ----
    x.fillStyle = '#b3221b'; x.fillRect(756, 10, 258, 44);
    x.fillStyle = '#ffffff'; x.font = '900 30px Arial, sans-serif'; x.textAlign = 'center';
    x.fillText('WARNING', 885, 33);
    x.fillStyle = '#141619'; x.fillRect(756, 58, 258, 188);
    x.fillStyle = '#f2f1ec'; x.textAlign = 'left'; x.font = '800 30px Arial, sans-serif';
    x.fillText('Hot Surface', 776, 92);
    x.font = '700 24px Arial, sans-serif';
    x.fillText('Can burn hands', 776, 136);
    x.fillText('Do not touch', 776, 174);
    x.fillStyle = '#f5c518'; x.fillRect(776, 200, 218, 30);
    x.fillStyle = '#141619'; x.font = '800 20px Arial, sans-serif'; x.textAlign = 'center';
    x.fillText('EDWARDS  STP-iXA3306C', 885, 216);
    return tex(c);
  };
  T.tmpNameplate = function () {
    const W = 640, H = 300, c = mk(W, H), x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#d9dad5'); g.addColorStop(0.5, '#f1f1ec'); g.addColorStop(1, '#c9cac4');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#22262a'; x.lineWidth = 8; x.strokeRect(6, 6, W - 12, H - 12);
    x.fillStyle = '#14161a'; x.textAlign = 'left'; x.textBaseline = 'middle';
    x.font = '900 70px Arial, sans-serif'; x.fillText('EDWARDS', 36, 66);
    x.fillStyle = '#1f4f9c'; x.fillRect(466, 34, 140, 62); x.fillStyle = '#fff'; x.font = '800 30px Arial, sans-serif'; x.textAlign = 'center'; x.fillText('STP', 536, 66);
    x.fillStyle = '#14161a'; x.textAlign = 'left'; x.font = '800 46px Arial, sans-serif'; x.fillText('STP-iXA3306C', 36, 146);
    x.font = '600 24px Arial, sans-serif'; x.fillText('MAGNETICALLY LEVITATED TURBOMOLECULAR PUMP', 36, 192);
    x.font = '600 22px Arial, sans-serif'; x.fillText('27700 rpm · 3200 L/s N₂ · 2650 L/s (ISO250F) · 200-240 V · KF40', 36, 232);
    x.fillText('S/N 042716 · YT820Z020 · made for LAM Research', 36, 266);
    return tex(c);
  };
  /* yellow VAT fabrication tag for the pendulum TGV actuator */
  T.vatTag = function () {
    const W = 384, H = 220, c = mk(W, H), x = c.getContext('2d');
    x.fillStyle = '#f2d21f'; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#161616'; x.lineWidth = 6; x.strokeRect(5, 5, W - 10, H - 10);
    x.fillStyle = '#161616'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '900 46px Arial, sans-serif'; x.fillText('VAT', W / 2, 42);
    x.font = '700 20px Arial, sans-serif'; x.fillText('made in Switzerland  CE', W / 2, 82);
    x.font = '600 18px Arial, sans-serif'; x.fillText('Fabrication No.', W / 2, 110);
    x.fillText('65048-PA52-AFA1', W / 2, 136);
    x.font = '700 20px Arial, sans-serif'; x.fillText('Series 65.0 · Type 98801-R1', W / 2, 168);
    x.font = '600 16px Arial, sans-serif'; x.fillText('Stepper actuator · 24 VDC', W / 2, 196);
    return tex(c);
  };

  /* =====================================================================
     v43 — CM1 · CM2 · CM3 capacitance manometer bank (MKS Baratron E27H)
     ===================================================================== */
  /* E27H body sticker (curved decal on the Ø 80 mm transducer body): big CM id + range */
  function cmSticker(id, range, role, accent) {
    const W = 512, H = 512, c = mk(W, H), x = c.getContext('2d');
    x.fillStyle = '#f3f1e9'; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#16191c'; x.lineWidth = 14; x.strokeRect(7, 7, W - 14, H - 14);
    x.fillStyle = accent; x.fillRect(20, 20, W - 40, 92);
    x.fillStyle = '#ffffff'; x.textAlign = 'left'; x.textBaseline = 'middle';
    x.font = '900 44px Arial, sans-serif'; x.fillText('MKS BARATRON®', 40, 68);
    x.textAlign = 'right'; x.font = '700 30px Arial, sans-serif'; x.fillText('E27H · 45°C', W - 36, 68);
    x.fillStyle = '#121417'; x.textAlign = 'center';
    x.font = '900 208px Arial, sans-serif'; x.fillText(id, W / 2, 244);
    x.font = '800 92px Arial, sans-serif'; x.fillText('(' + range + ')', W / 2, 390);
    x.fillStyle = '#2a2e33'; x.font = '700 30px Arial, sans-serif'; x.fillText(role, W / 2, 462);
    return tex(c);
  }
  T.cm1 = function () { return cmSticker('CM1', '1 Torr', 'LOW RANGE · PROCESS CONTROL', '#1f5fb0'); };
  T.cm2 = function () { return cmSticker('CM2', '10 Torr', 'CROSSOVER · MID RANGE', '#c98214'); };
  T.cm3 = function () { return cmSticker('CM3', '1000 Torr', 'ATM · VENT / ROUGH CHECK', '#1f7d4b'); };
  /* MKS band-label collar (full 360° wrap, repeated ×2 around the Ø 83 mm band on the body top) */
  function cmBand(id, range, accent) {
    const W = 2048, H = 200, c = mk(W, H), x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#dadde1'); g.addColorStop(0.45, '#b6bbc1'); g.addColorStop(1, '#cdd1d5');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(22,26,30,0.28)'; x.fillRect(0, 0, W, 9); x.fillRect(0, H - 9, W, 9);
    x.textBaseline = 'middle';
    for (let k = 0; k < 2; k++) {
      const ox = k * 1024;
      // oval MKS logo
      x.strokeStyle = '#17191c'; x.lineWidth = 9;
      x.beginPath(); x.ellipse(ox + 168, 100, 142, 66, 0, 0, Math.PI * 2); x.stroke();
      x.fillStyle = '#17191c'; x.textAlign = 'center'; x.font = '900 78px Arial, sans-serif'; x.fillText('MKS', ox + 168, 102);
      x.textAlign = 'left';
      if (k === 0) {
        x.font = '900 62px Arial, sans-serif'; x.fillText('BARATRON®', ox + 340, 70);
        x.font = '700 40px Arial, sans-serif'; x.fillText('ETCH MANOMETER · 45°C HEATED · 15-PIN D-SUB', ox + 340, 140);
      } else {
        x.fillStyle = accent; x.font = '900 66px Arial, sans-serif'; x.fillText(id + ' · FULL SCALE ' + range.toUpperCase(), ox + 340, 72);
        x.fillStyle = '#17191c'; x.font = '700 40px Arial, sans-serif'; x.fillText('CAPACITANCE MANOMETER · INCONEL® · VERTICAL CAL', ox + 340, 140);
      }
    }
    return tex(c);
  }
  T.cmBand1 = function () { return cmBand('CM1', '1 Torr', '#1f5fb0'); };
  T.cmBand2 = function () { return cmBand('CM2', '10 Torr', '#c98214'); };
  T.cmBand3 = function () { return cmBand('CM3', '1000 Torr', '#1f7d4b'); };
  /* heated distribution manifold nameplate */
  T.cmManifoldTag = function () {
    const W = 1024, H = 224, c = mk(W, H), x = c.getContext('2d');
    x.fillStyle = '#1d2227'; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#c9d0d6'; x.lineWidth = 8; x.strokeRect(5, 5, W - 10, H - 10);
    x.fillStyle = '#f1f4f6'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '900 74px Arial, sans-serif'; x.fillText('MANOMETER MANIFOLD', W / 2, 78);
    x.fillStyle = '#f2c21c'; x.fillRect(46, 126, W - 92, 4);
    x.fillStyle = '#d5dce2';
    const sub = 'CM1 · CM2 · CM3   ·   HEATED 100°C   ·   1 / 10 / 1000 TORR';
    let sz = 38; x.font = '700 ' + sz + 'px Arial, sans-serif';
    while (x.measureText(sub).width > W - 92 && sz > 16) { sz -= 2; x.font = '700 ' + sz + 'px Arial, sans-serif'; }
    x.fillText(sub, W / 2, 172);
    return tex(c);
  };
  /* manifold silicone heater jacket tag */
  T.cmHeaterTag = function () {
    const W = 384, H = 320, c = mk(W, H), x = c.getContext('2d');
    x.fillStyle = '#f3f2ee'; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#1b1b1b'; x.lineWidth = 6; x.strokeRect(5, 5, W - 10, H - 10);
    x.fillStyle = '#161616'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '800 40px Arial, sans-serif'; x.fillText('MANIFOLD HEATER', W / 2, 56);
    x.font = '700 32px Arial, sans-serif'; x.fillText('100°C · 120 VAC · 80 W', W / 2, 118);
    x.fillStyle = '#f2c21c'; x.fillRect(34, 150, W - 68, 8);
    x.fillStyle = '#161616'; x.font = '700 30px Arial, sans-serif';
    x.fillText('MKS SILICONE JACKET', W / 2, 200);
    x.font = '600 26px Arial, sans-serif';
    x.fillText('HTR-CM · LAM 678-901442-001', W / 2, 248);
    x.fillText('S/N 1537C42107', W / 2, 290);
    return tex(c);
  };

  global.KiyoTex = T;
})(window);
