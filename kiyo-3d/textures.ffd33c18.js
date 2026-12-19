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

  /* ---------- 15. GEN front plates ---------- */
  T.apexFace = function () {
    const c = mk(768, 256), x = c.getContext('2d');
    x.fillStyle = '#3d4247'; x.fillRect(0, 0, 768, 256);
    const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(1, 'rgba(0,0,0,0.25)');
    x.fillStyle = g; x.fillRect(0, 0, 768, 256);
    // fan grille
    x.fillStyle = '#1d2024'; x.beginPath(); x.arc(96, 116, 66, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#555b62'; x.lineWidth = 4;
    for (let r = 14; r < 66; r += 13) { x.beginPath(); x.arc(96, 116, r, 0, Math.PI * 2); x.stroke(); }
    x.beginPath(); x.moveTo(36, 116); x.lineTo(156, 116); x.moveTo(96, 56); x.lineTo(96, 176); x.stroke();
    // nameplate
    x.fillStyle = '#1a1d20'; rr(x, 210, 30, 330, 62, 6); x.fill();
    x.fillStyle = '#f1f1ee'; x.font = '900 44px Arial, sans-serif'; x.textBaseline = 'middle'; x.fillText('Apex', 226, 62);
    x.fillStyle = '#e94a2c'; x.fillText('1513', 356, 62);
    x.fillStyle = '#c9ced3'; x.font = '600 22px Arial, sans-serif'; x.fillText('BIAS RF GEN    A45', 216, 116);
    x.fillText('208 V   Water Control', 216, 150);
    // status LED column
    const leds = [['AC On', '#3ee07f'], ['RF On', '#3ee07f'], ['Interlock', '#ffb020'], ['Power Limit', '#5a6169'], ['Overtemp', '#5a6169'], ['Alarm', '#5a6169']];
    leds.forEach(function (l, i) {
      const y = 44 + i * 32;
      x.fillStyle = l[1]; x.beginPath(); x.arc(600, y, 7, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#d5d9dd'; x.font = '600 20px Arial, sans-serif'; x.fillText(l[0], 618, y + 1);
    });
    return tex(c);
  };
  T.lamRfFace = function () {
    const c = mk(1024, 384), x = c.getContext('2d');
    x.fillStyle = '#e3e5e4'; x.fillRect(0, 0, 1024, 384);
    for (let i = 0; i < 900; i++) {
      const v = 205 + Math.random() * 40 | 0;
      x.fillStyle = 'rgba(' + v + ',' + v + ',' + (v - 3) + ',0.25)';
      x.fillRect(Math.random() * 1024, Math.random() * 384, 20 + Math.random() * 120, 1 + Math.random() * 3);
    }
    // warning label
    x.fillStyle = '#f4f4f1'; x.fillRect(60, 176, 420, 156); x.strokeStyle = '#111'; x.lineWidth = 6; x.strokeRect(60, 176, 420, 156);
    x.fillStyle = '#d2401e'; x.fillRect(68, 184, 404, 44);
    x.fillStyle = '#fff'; x.font = '900 30px Arial, sans-serif'; x.textBaseline = 'middle'; x.fillText('▲ WARNING', 80, 207);
    hazardTriangle(x, 130, 284, 72);
    x.fillStyle = '#141414'; x.font = '700 22px Arial, sans-serif'; x.fillText('13.56 MHz', 182, 252);
    x.font = '600 18px Arial, sans-serif'; x.fillText('Can cause serious injury.', 182, 282); x.fillText('Turn power off before', 182, 306); x.fillText('removing cover.', 182, 326);
    // attention box
    x.fillStyle = '#f6f6f3'; x.fillRect(540, 218, 400, 94); x.strokeStyle = '#111'; x.lineWidth = 5; x.strokeRect(540, 218, 400, 94);
    x.fillStyle = '#141414'; x.font = '900 26px Arial, sans-serif'; x.fillText('ATTENTION', 556, 244);
    x.font = '600 16px Arial, sans-serif'; x.fillText('AFTER REPLACING COVER, INSTALL ALL SCREWS,', 556, 270); x.fillText('LOCK WASHERS AND FLAT WASHERS.', 556, 290);
    // vent patch
    x.fillStyle = '#c9ccca'; x.fillRect(700, 40, 240, 100);
    x.fillStyle = '#5d6165';
    for (let j = 0; j < 7; j++) for (let i = 0; i < 16; i++) { x.beginPath(); x.arc(716 + i * 14.6, 54 + j * 12.5, 3.4, 0, Math.PI * 2); x.fill(); }
    // screws
    x.fillStyle = '#8a8f93';
    for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(40 + i * 118, 22, 9, 0, Math.PI * 2); x.fill(); x.beginPath(); x.arc(40 + i * 118, 362, 9, 0, Math.PI * 2); x.fill(); }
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

  global.KiyoTex = T;
})(window);
