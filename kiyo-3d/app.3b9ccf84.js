/* =====================================================================
   Kiyo 3D Viewer — app glue: camera, picking, UI, transfer animation
   ===================================================================== */
(function () {
  'use strict';

  /* runtime error collector — lets verification scripts read console-level errors */
  window.__kiyoErrors = window.__kiyoErrors || [];
  window.addEventListener('error', (e) => { try { window.__kiyoErrors.push(String((e && (e.message || e.error)) || 'error')); } catch (x) { /* ignore */ } });
  window.addEventListener('unhandledrejection', (e) => { try { window.__kiyoErrors.push('unhandledrejection: ' + String(e && e.reason)); } catch (x) { /* ignore */ } });

  const E = window.KiyoEngine;
  const KM = window.KiyoModels;
  const KC = window.KiyoChamber;
  const clamp = E.clamp, lerp = E.lerp, smooth = E.smooth, DEG = E.DEG;

  const $ = (id) => document.getElementById(id);
  const canvas = $('gl');
  const fatalEl = $('fatal');

  function showFatal(msg) {
    fatalEl.hidden = false;
    fatalEl.innerHTML = '';
    const box = document.createElement('div');
    box.className = 'fatal-box';
    const p = document.createElement('p');
    p.textContent = msg;
    const btn = document.createElement('button');
    btn.className = 'btn primary';
    btn.textContent = '다시 시도';
    btn.addEventListener('click', () => { try { location.reload(); } catch (e) { /* ignore */ } });
    box.appendChild(p); box.appendChild(btn);
    fatalEl.appendChild(box);
  }

  let R, M, ctx;
  try {
    R = new E.Renderer(canvas);
    R.onContextLost = () => showFatal('그래픽(WebGL) 컨텍스트가 유실되었습니다. 다시 시도 버튼을 눌러 새로고침해 주세요.');
    M = KM.makeMaterials();
    ctx = { makeLabel: (spec) => R.makeLabel(spec) };
    ctx.labels = KM.makeLabels(ctx);
  } catch (err) {
    console.error('[Kiyo] init failed', err);
    showFatal('3D 뷰어를 시작할 수 없습니다. ' + (err && err.message ? err.message : err));
    return;
  }

  /* ------------------------------------------------------------------ */
  const MIN_DIST = 0.75, MAX_DIST = 16;
  const state = {
    ver: 0, mode: 'cluster', skin: true, cutaway: true,
    explodeTarget: 0, explode: 0, plasmaOn: false, plasma: 0,
    transfer: false, autoRotate: false, selected: null, gen: 'lvbp', genCover: true
  };
  const rstate = { skin: true, cutaway: true, plasma: 0, transfer: false, explode: 0, gen: 'lvbp', genCover: true };
  window.__kiyoState = rstate;

  let scene = null;
  const cam = { yaw: 0, pitch: 0.3, dist: 7, target: [0, 1.1, 0.2], fov: 38 * DEG };
  const camT = { yaw: 0, pitch: 0.3, dist: 7, target: [0, 1.1, 0.2] };

  /* ------------------------------------------------------------------ */
  /*  UI refs                                                           */
  /* ------------------------------------------------------------------ */
  const verStrip = $('verStrip'), partChips = $('partChips'), hintEl = $('hint');
  const btnCluster = $('btnCluster'), btnChamber = $('btnChamber');
  const ctrlCluster = $('ctrlCluster'), ctrlChamber = $('ctrlChamber');
  const btnTransfer = $('btnTransfer'), btnPlasmaC = $('btnPlasmaC'), btnSkin = $('btnSkin'), btnGen = $('btnGen'), btnGenCover = $('btnGenCover');
  const btnPlasma = $('btnPlasma'), btnCut = $('btnCut');
  const explodeEl = $('explode'), explodeVal = $('explodeVal');
  const sheet = $('sheet'), sheetTag = $('sheetTag'), sheetKo = $('sheetKo'), sheetEn = $('sheetEn'), sheetRole = $('sheetRole'), sheetSpecs = $('sheetSpecs');
  const infoSheet = $('infoSheet');
  const camBar = $('camBar'), btnRotate = $('btnRotate');

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* version strip */
  KM.VERSIONS.forEach((v, i) => {
    const b = document.createElement('button');
    b.className = 'ver-chip' + (i === 0 ? ' on' : '');
    b.style.setProperty('--accent', v.accent);
    b.dataset.idx = i;
    b.innerHTML = `<span>${esc(v.chip)}</span><small>${esc(v.era)} · ${esc(v.node)}</small>`;
    b.addEventListener('click', () => setVersion(i));
    verStrip.appendChild(b);
  });

  function updateVerStrip() {
    [...verStrip.children].forEach((el, i) => el.classList.toggle('on', i === state.ver));
  }
  function updateHeader() {
    const v = KM.VERSIONS[state.ver];
    $('verLine').textContent = v.name + ' · ' + v.era + ' · ' + v.platform;
  }

  /* ------------------------------------------------------------------ */
  /*  Scene build / camera                                              */
  /* ------------------------------------------------------------------ */
  function fitFactor() {
    const a = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    return a < 1.0 ? Math.min(1.85, 1.02 / Math.max(0.5, a)) : 1.0;
  }

  function resetCamera() {
    if (!scene) return;
    const v = scene.view;
    camT.yaw = v.yaw; camT.pitch = v.pitch; camT.dist = v.dist * fitFactor();
    camT.target = v.target.slice();
    cam.yaw = camT.yaw; cam.pitch = camT.pitch; cam.dist = camT.dist;
    cam.target = v.target.slice();
  }

  function buildScene() {
    R.disposeScene();
    const ver = KM.VERSIONS[state.ver];
    state.selected = null;
    sheet.hidden = true; infoSheet.hidden = true;
    document.body.classList.remove('has-sheet');
    let sc;
    try {
      sc = state.mode === 'cluster' ? KM.buildCluster(ver, ctx, M) : KC.buildChamber(ver, ctx, M);
    } catch (err) {
      console.error('[Kiyo] build failed', err);
      showFatal('3D 장면을 생성하지 못했습니다: ' + err.message);
      return;
    }
    scene = sc;
    R.setScene(sc);
    state.explode = 0; state.explodeTarget = 0;
    if (explodeEl) { explodeEl.value = '0'; explodeVal.textContent = '0%'; }
    if (state.mode !== 'cluster') { state.transfer = false; }
    renderChips();
    updateToggles();
    updateHeader();
    updateVerStrip();
    resetCamera();
    // prepare explode positions
    for (const n of sc.nodes) { if (n.geo) n._curPos = n.basePos.slice(); }
  }

  function renderChips() {
    const ver = KM.VERSIONS[state.ver];
    const active = scene ? KC.activeParts(scene) : new Set();
    const list = KC.partsFor(ver, state.mode).filter((p) => active.has(p.key));
    partChips.innerHTML = '';
    list.forEach((p) => {
      const b = document.createElement('button');
      b.className = 'chip';
      b.dataset.key = p.key;
      b.textContent = chipLabel(p);
      b.addEventListener('click', () => {
        if (state.selected === p.key) deselect();
        else selectPart(p.key);
      });
      partChips.appendChild(b);
    });
    if (state.selected) {
      [...partChips.children].forEach((el) => el.classList.toggle('on', el.dataset.key === state.selected));
    }
  }
  function chipLabel(p) {
    let t = p.ko.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
    if (t.length > 22) t = t.slice(0, 21) + '…';
    return t;
  }

  /* ------------------------------------------------------------------ */
  /*  Selecting parts & inspector                                       */
  /* ------------------------------------------------------------------ */
  function selectPart(key) {
    const ver = KM.VERSIONS[state.ver];
    const info = KC.partInfo(ver, key);
    if (!info) return;
    state.selected = key;
    [...partChips.children].forEach((el) => el.classList.toggle('on', el.dataset.key === key));
    sheetTag.textContent = info.tag || (state.mode === 'chamber' ? 'CHAMBER' : 'CLUSTER');
    sheetKo.textContent = info.ko;
    sheetEn.textContent = info.en;
    sheetRole.textContent = info.role;
    sheetSpecs.innerHTML = info.specs.map((s) => `<div class="spec"><b>${esc(s[0])}</b><span>${esc(s[1])}</span></div>`).join('');
    sheet.hidden = false;
    infoSheet.hidden = true;
    document.body.classList.add('has-sheet');
    hintEl.classList.add('fade');
  }
  function deselect() {
    state.selected = null;
    sheet.hidden = true;
    document.body.classList.remove('has-sheet');
    [...partChips.children].forEach((el) => el.classList.remove('on'));
  }

  function focusSelected() {
    if (!state.selected || !scene) return;
    const sel = state.selected;
    const rstateNow = { state: rstate };
    const worldBox = (nd) => {
      if (!nd.geo || !nd._bb || !nd._model || nd.visible === false) return null;
      if (typeof nd.visibleFn === 'function' && !nd.visibleFn(0, rstateNow)) return null;
      const bb = nd._bb, mm = nd._model;
      const out = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
      for (let k = 0; k < 8; k++) {
        const x = k & 1 ? bb[3] : bb[0], y = k & 2 ? bb[4] : bb[1], z = k & 4 ? bb[5] : bb[2];
        const wx = mm[0] * x + mm[4] * y + mm[8] * z + mm[12];
        const wy = mm[1] * x + mm[5] * y + mm[9] * z + mm[13];
        const wz = mm[2] * x + mm[6] * y + mm[10] * z + mm[14];
        out[0] = Math.min(out[0], wx); out[3] = Math.max(out[3], wx);
        out[1] = Math.min(out[1], wy); out[4] = Math.max(out[4], wy);
        out[2] = Math.min(out[2], wz); out[5] = Math.max(out[5], wz);
      }
      return out;
    };
    // pick the node of this part closest to the current camera target (so one tower's part is framed)
    let best = null, bestD = 1e9;
    const boxes = [];
    for (const nd of scene.nodes) {
      if (nd.part !== sel) continue;
      const wb = worldBox(nd);
      if (!wb) continue;
      const cx = (wb[0] + wb[3]) / 2, cy = (wb[1] + wb[4]) / 2, cz = (wb[2] + wb[5]) / 2;
      boxes.push({ nd, wb, cx, cy, cz });
      const d = Math.hypot(cx - camT.target[0], (cy - camT.target[1]) * 0.6, cz - camT.target[2]);
      if (d < bestD) { bestD = d; best = { cx, cy, cz }; }
    }
    if (!best || !boxes.length) return;
    // union boxes whose centre is near the chosen node (same assembly)
    let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (const b of boxes) {
      const near = Math.hypot(b.cx - best.cx, b.cy - best.cy, b.cz - best.cz);
      if (near > 0.75) continue;
      mn[0] = Math.min(mn[0], b.wb[0]); mn[1] = Math.min(mn[1], b.wb[1]); mn[2] = Math.min(mn[2], b.wb[2]);
      mx[0] = Math.max(mx[0], b.wb[3]); mx[1] = Math.max(mx[1], b.wb[4]); mx[2] = Math.max(mx[2], b.wb[5]);
    }
    camT.target = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2];
    const size = Math.max(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2], 0.25);
    const fit = state.mode === 'chamber' ? 2.1 : 2.3;
    camT.dist = clamp(size * fit + 0.35, 0.95, 7.2) * (fitFactor() > 1 ? 1 + (fitFactor() - 1) * 0.35 : 1);
    camT.pitch = clamp(camT.pitch, 0.14, 0.72);
  }

  /* ------------------------------------------------------------------ */
  /*  Version info sheet                                                */
  /* ------------------------------------------------------------------ */
  function openInfo() {
    const v = KM.VERSIONS[state.ver];
    $('infoEra').textContent = v.era + ' · ' + v.node;
    $('infoName').textContent = v.name;
    $('infoEn').textContent = v.badge + ' · ' + v.platform;
    $('infoSummary').textContent = v.blurb;
    const kv = [
      ['플랫폼', v.platform], ['프로세스 챔버', v.pm + ' PM (' + (v.id === 'gx' ? 'e6 · 좌2·우2·후2' : 'e4 · 좌2·우2') + ')'],
      ['로드포트', v.lp + ' LP · Carrier 25매/Lot'], ['소스', v.coil === 'dual' ? 'TCP 듀얼 코일' : 'TCP 단일 코일'],
      ['가스', v.gas === 'jts2' ? 'JetStream 2 (16+1)' : (v.gas === 'jets' ? 'JetStream' : 'Gas Cabinet ' + v.gasLines + ' 라인')],
      ['에지링', v.id === 'gx' ? 'Corvus T (TES 2.5)' : (v.id === 'f' ? '4-zone ESC + Hydra' : 'Si / Quartz')]
    ];
    $('infoKv').innerHTML = kv.map((r) => `<div><b>${esc(r[0])}</b><span>${esc(r[1])}</span></div>`).join('');
    $('infoApps').innerHTML = (v.apps || []).map((a) => `<span class="tag">${esc(a)}</span>`).join('');
    $('infoSig').innerHTML = (v.sig || []).map((s) => `<li>${esc(s)}</li>`).join('');
    $('infoSig').style.setProperty('--accent', v.accent);
    $('infoSamsung').textContent = '삼성전자 라인: ' + v.samsung;
    infoSheet.hidden = false; sheet.hidden = true;
    document.body.classList.add('has-sheet');
    hintEl.classList.add('fade');
  }
  function closeInfo() {
    infoSheet.hidden = true;
    if (!state.selected) document.body.classList.remove('has-sheet');
  }

  /* ------------------------------------------------------------------ */
  /*  Toggles / mode / version                                          */
  /* ------------------------------------------------------------------ */
  function updateToggles() {
    btnTransfer.classList.toggle('on', state.transfer);
    btnTransfer.setAttribute('aria-pressed', state.transfer);
    btnPlasmaC.classList.toggle('on', state.plasmaOn);
    btnPlasmaC.setAttribute('aria-pressed', state.plasmaOn);
    btnPlasma.classList.toggle('on', state.plasmaOn);
    btnPlasma.setAttribute('aria-pressed', state.plasmaOn);
    btnSkin.classList.toggle('on', state.skin);
    btnSkin.setAttribute('aria-pressed', state.skin);
    btnSkin.innerHTML = '<span class="dot"></span>' + (state.skin ? '클린룸 커버 ON' : '클린룸 커버 OFF · 내부');
    btnCut.classList.toggle('on', state.cutaway);
    btnCut.setAttribute('aria-pressed', state.cutaway);
    btnRotate.classList.toggle('on', state.autoRotate);
    btnRotate.setAttribute('aria-pressed', state.autoRotate);
    if (btnGen) {
      btnGen.classList.toggle('on', state.gen === 'hvbp');
      btnGen.setAttribute('aria-pressed', state.gen === 'hvbp');
      btnGen.textContent = 'Bias Gen · ' + state.gen.toUpperCase();
    }
    if (btnGenCover) {
      btnGenCover.classList.toggle('on', state.genCover);
      btnGenCover.setAttribute('aria-pressed', state.genCover);
      btnGenCover.innerHTML = '<span class="dot"></span>' + (state.genCover ? 'GEN 커버 ON' : 'GEN 커버 탈착 · 본체');
    }
  }

  function setMode(mode) {
    if (state.mode === mode) return;
    state.mode = mode;
    btnCluster.classList.toggle('on', mode === 'cluster');
    btnChamber.classList.toggle('on', mode === 'chamber');
    btnCluster.setAttribute('aria-selected', mode === 'cluster');
    btnChamber.setAttribute('aria-selected', mode === 'chamber');
    ctrlCluster.hidden = mode !== 'cluster';
    ctrlChamber.hidden = mode !== 'chamber';
    buildScene();
  }

  function setVersion(i) {
    if (i === state.ver) return;
    state.ver = i;
    buildScene();
  }

  /* events */
  btnCluster.addEventListener('click', () => setMode('cluster'));
  btnChamber.addEventListener('click', () => setMode('chamber'));
  $('btnInfo').addEventListener('click', () => { if (infoSheet.hidden) openInfo(); else closeInfo(); });
  $('infoClose').addEventListener('click', closeInfo);
  $('sheetClose').addEventListener('click', () => deselect());
  $('btnDeselect').addEventListener('click', () => deselect());
  $('btnFocus').addEventListener('click', () => focusSelected());
  btnTransfer.addEventListener('click', () => { state.transfer = !state.transfer; state.autoRotate = false; updateToggles(); });
  const togglePlasma = () => { state.plasmaOn = !state.plasmaOn; updateToggles(); };
  btnPlasmaC.addEventListener('click', togglePlasma);
  btnPlasma.addEventListener('click', togglePlasma);
  btnSkin.addEventListener('click', () => { state.skin = !state.skin; state.genCover = state.skin; updateToggles(); });
  if (btnGenCover) btnGenCover.addEventListener('click', () => { state.genCover = !state.genCover; updateToggles(); });
  btnGen.addEventListener('click', () => { state.gen = state.gen === 'lvbp' ? 'hvbp' : 'lvbp'; KM.runtime.gen = state.gen; updateToggles(); if (state.selected === 'biasgen') selectPart('biasgen'); });
  btnCut.addEventListener('click', () => { state.cutaway = !state.cutaway; updateToggles(); });
  explodeEl.addEventListener('input', () => {
    const v = Number(explodeEl.value);
    state.explodeTarget = v / 100;
    explodeVal.textContent = v + '%';
  });
  btnRotate.addEventListener('click', () => { state.autoRotate = !state.autoRotate; updateToggles(); });
  camBar.querySelectorAll('button[data-cam]').forEach((b) => {
    b.addEventListener('click', () => {
      if (!scene) return;
      const p = scene.view.presets[b.dataset.cam];
      if (!p) return;
      state.autoRotate = false;
      camT.yaw = p.yaw; camT.pitch = p.pitch;
      updateToggles();
    });
  });

  /* ------------------------------------------------------------------ */
  /*  Pointer controls                                                   */
  /* ------------------------------------------------------------------ */
  const pointers = new Map();
  let downInfo = null, pinch = null;
  const touchHint = () => hintEl.classList.add('fade');

  canvas.addEventListener('pointerdown', (e) => {
    try { if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId); } catch (err) { /* some webviews refuse capture */ }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      downInfo = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 };
      pinch = null;
    } else if (pointers.size === 2) {
      const pts = [...pointers.values()];
      pinch = {
        d0: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1,
        dist0: camT.dist,
        mid0: { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 },
        target0: camT.target.slice()
      };
      downInfo = null;
    }
    canvas.classList.add('dragging');
    touchHint();
  });

  canvas.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      if (downInfo) downInfo.moved += Math.abs(dx) + Math.abs(dy);
      camT.yaw -= dx * 0.0068;
      camT.pitch = clamp(camT.pitch + dy * 0.0058, -0.04, 1.44);
      if (state.autoRotate) { state.autoRotate = false; updateToggles(); }
      cam.yaw += (camT.yaw - cam.yaw) * 0.65;
      cam.pitch += (camT.pitch - cam.pitch) * 0.65;
    } else if (pointers.size === 2 && pinch) {
      const pts = [...pointers.values()];
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      camT.dist = clamp(pinch.dist0 * (pinch.d0 / d), MIN_DIST, MAX_DIST);
      cam.dist += (camT.dist - cam.dist) * 0.5;
      // pan (2-finger drag): move target opposite to finger movement
      const mdx = mid.x - pinch.mid0.x, mdy = mid.y - pinch.mid0.y;
      const k = camT.dist * 0.0014;
      const cy = Math.cos(camT.yaw), sy = Math.sin(camT.yaw);
      camT.target[0] = clamp(pinch.target0[0] - cy * mdx * k, -3, 3);
      camT.target[2] = clamp(pinch.target0[2] + sy * mdx * k, -3, 3);
      camT.target[1] = clamp(pinch.target0[1] + mdy * k, 0.05, 2.6);
    }
  });

  function endPointer(e) {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
    if (pointers.size === 0) {
      canvas.classList.remove('dragging');
      if (downInfo && e.type === 'pointerup') {
        const dt = performance.now() - downInfo.t;
        const dist = Math.hypot(e.clientX - downInfo.x, e.clientY - downInfo.y);
        if (dist < 9 && dt < 450) handleTap(e.clientX, e.clientY);
      }
      downInfo = null;
    }
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    camT.dist = clamp(camT.dist * Math.exp(e.deltaY * 0.0011), MIN_DIST, MAX_DIST);
    touchHint();
  }, { passive: false });

  function handleTap(x, y) {
    if (!scene) return;
    const res = R.pick(x, y, cam);
    if (res && res.part) selectPart(res.part);
    else if (state.selected) deselect();
  }

  /* ------------------------------------------------------------------ */
  /*  Chamber explode                                                   */
  /* ------------------------------------------------------------------ */
  function applyExplode() {
    if (!scene) return;
    for (const n of scene.nodes) {
      if (!n.geo) continue;
      const e = n.explode;
      if (!n._curPos) n._curPos = n.basePos.slice();
      n._curPos[0] = n.basePos[0] + e[0] * state.explode;
      n._curPos[1] = n.basePos[1] + e[1] * state.explode;
      n._curPos[2] = n.basePos[2] + e[2] * state.explode;
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Wafer transfer animation (cluster view)                           */
  /* ------------------------------------------------------------------ */
  const T_CYCLE = 13.5;
  const ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const seg = (t, a, b) => ease((t - a) / (b - a));

  /* 2-link planar IK: base at (bx,bz), target tip at (tx,tz); links extend along local +Z */
  function ik2(bx, bz, tx, tz, L1, L2) {
    let dx = tx - bx, dz = tz - bz;
    let d = Math.hypot(dx, dz);
    const dMax = L1 + L2 - 0.004, dMin = Math.abs(L1 - L2) + 0.004;
    d = clamp(d, dMin, dMax);
    const alpha = Math.atan2(dx, dz);
    const cosB = (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d);
    const beta = Math.acos(clamp(cosB, -1, 1));
    const upperYaw = alpha - beta;
    const ex = bx + Math.sin(upperYaw) * L1, ez = bz + Math.cos(upperYaw) * L1;
    const tipX = bx + Math.sin(alpha) * d, tipZ = bz + Math.cos(alpha) * d;
    const foreYaw = Math.atan2(tipX - ex, tipZ - ez);
    return { hubYaw: alpha, upperRel: -beta, foreRel: foreYaw - upperYaw, tipX, tipZ };
  }

  const EF_L1 = 0.34, EF_L2 = 0.42, VT_L1 = 0.48, VT_L2 = 0.56;

  function updateTransfer(time) {
    if (!scene || !scene.nodeByName) return;
    const nd = scene.nodeByName;
    const wafer = nd['xfer_wafer'];
    const hubE = nd['efem_hub'], arm1 = nd['efem_arm1'], arm2 = nd['efem_arm2'], carr = nd['efem_base_carriage'];
    const hubA = nd['tm_hubA'], armA = nd['tm_armA'], foreA = nd['tm_foreA'];
    const hubB = nd['tm_hubB'], armB = nd['tm_armB'], foreB = nd['tm_foreB'];
    if (!wafer || !hubE || !hubA) return;
    const tr = scene.transfer;
    const bzE = hubE.basePos[2];

    const poseEfem = (bx, tipX, tipZ) => {
      if (carr) { carr._curPos = [bx, carr.basePos[1], carr.basePos[2]]; }
      hubE._curPos = [bx, hubE.basePos[1], bzE];
      const s = ik2(bx, bzE, tipX, tipZ, EF_L1, EF_L2);
      hubE.rot[1] = s.hubYaw; arm1.rot[1] = s.upperRel; arm2.rot[1] = s.foreRel;
    };
    const poseVtm = (hub, arm, fore, tx, tz) => {
      const s = ik2(0, 0, tx, tz, VT_L1, VT_L2);
      hub.rot[1] = s.hubYaw; arm.rot[1] = s.upperRel; fore.rot[1] = s.foreRel;
    };
    const pointAt = (yaw, r) => [Math.sin(yaw) * r, Math.cos(yaw) * r];

    if (!state.transfer) {
      wafer.visible = false;
      poseEfem(tr.lpMid, tr.lpMid, bzE + 0.09);
      poseVtm(hubA, armA, foreA, 0, -0.32);
      poseVtm(hubB, armB, foreB, 0.14, -0.32);
      return;
    }

    const cyc = Math.floor(time / T_CYCLE);
    const t = time - cyc * T_CYCLE;
    const ll = tr.ll[cyc % 2];
    const pm = tr.pm[cyc % tr.pm.length];
    const lpX = tr.lpMid;

    /* --- EFEM robot tip path --- */
    let bx = lpX, tipX = lpX, tipZ = 1.70;
    if (t < 0.8) { bx = lpX; tipX = lpX; tipZ = 1.70; }
    else if (t < 1.3) { const s = seg(t, 0.8, 1.3); bx = lpX; tipX = lpX; tipZ = lerp(1.70, 1.50, s); }
    else if (t < 2.1) { const s = seg(t, 1.3, 2.1); bx = lerp(lpX, 0, s); tipX = lerp(lpX, 0, s); tipZ = lerp(1.50, 1.16, s); }
    else if (t < 2.8) { bx = 0; tipX = 0; tipZ = 1.16; }
    else if (t < 3.5) { const s = seg(t, 2.8, 3.5); bx = lerp(0, ll.cx, s); tipX = lerp(0, ll.cx, s); tipZ = lerp(1.16, ll.cz + 0.26, s); }
    else if (t < 4.2) { const s = seg(t, 3.5, 4.2); bx = ll.cx; tipX = ll.cx; tipZ = lerp(ll.cz + 0.26, ll.cz + 0.03, s); }
    else if (t < 4.8) { const s = seg(t, 4.2, 4.8); bx = ll.cx; tipX = ll.cx; tipZ = lerp(ll.cz + 0.03, ll.cz + 0.30, s); }
    else { const s = Math.min(1, (t - 4.8) / 0.5); bx = ll.cx; tipX = ll.cx; tipZ = lerp(ll.cz + 0.30, 1.32, s); }
    poseEfem(bx, tipX, tipZ);

    /* --- VTM robot arm A tip path --- */
    const angLL = Math.atan2(ll.cx, ll.cz);
    const angPM = Math.atan2(pm.x, pm.z);
    let dAng = angPM - angLL; while (dAng > Math.PI) dAng -= Math.PI * 2; while (dAng < -Math.PI) dAng += Math.PI * 2;
    let vtX, vtZ;
    const parkA = pointAt(Math.PI * 0.86, 0.32);
    if (t < 6.2) { vtX = parkA[0]; vtZ = parkA[1]; }
    else if (t < 7.0) { const s = seg(t, 6.2, 7.0); vtX = lerp(parkA[0], ll.cx, s); vtZ = lerp(parkA[1], ll.cz, s); }
    else if (t < 7.6) { const s = seg(t, 7.0, 7.6); const p = pointAt(angLL, 0.52); vtX = lerp(ll.cx, p[0], s); vtZ = lerp(ll.cz, p[1], s); }
    else if (t < 8.6) { const s = seg(t, 7.6, 8.6); const p = pointAt(angLL + dAng * s, 0.52); vtX = p[0]; vtZ = p[1]; }
    else if (t < 9.4) { const s = seg(t, 8.6, 9.4); const p = pointAt(angPM, lerp(0.52, 0.965, s)); vtX = p[0]; vtZ = p[1]; }
    else if (t < 9.7) { const p = pointAt(angPM, 0.965); vtX = p[0]; vtZ = p[1]; }
    else if (t < 10.5) { const s = seg(t, 9.7, 10.5); const p = pointAt(angPM, lerp(0.965, 0.46, s)); vtX = p[0]; vtZ = p[1]; }
    else { const p = pointAt(angPM, 0.46); vtX = p[0]; vtZ = p[1]; }
    poseVtm(hubA, armA, foreA, vtX, vtZ);
    // arm B parked opposite side
    const parkB = pointAt(Math.PI * 0.98 + 0.5 * Math.sin(time * 0.6), 0.34);
    poseVtm(hubB, armB, foreB, parkB[0], parkB[1]);

    /* --- wafer position --- */
    const yCarry = 1.026, yLL = 1.012, yESC = 1.006;
    let wx = pm.x, wy = yESC, wz = pm.z, vis = true;
    if (t < 0.8) { const s = seg(t, 0.0, 0.8); wx = lpX; wy = 1.03; wz = lerp(1.93, 1.70, s); }
    else if (t < 4.2) {
      if (t >= 2.1 && t < 2.8) { wx = 0; wz = 1.16; wy = 1.085; }
      else { wx = tipX; wz = tipZ; wy = yCarry; }
    } else if (t < 6.2) { wx = ll.cx; wz = ll.cz; wy = lerp(1.026, yLL, seg(t, 4.2, 4.8)); }
    else if (t < 7.0) { wx = vtX; wz = vtZ; wy = yLL; }
    else if (t < 9.4) { wx = vtX; wz = vtZ; wy = yCarry; }
    else if (t < 9.7) { wx = pm.x; wz = pm.z; wy = lerp(yCarry, yESC, seg(t, 9.4, 9.7)); }
    else if (t < 13.1) { wx = pm.x; wz = pm.z; wy = yESC; }
    else { vis = false; }
    wafer.visible = vis;
    if (vis) {
      wafer._curPos = [wx, wy, wz];
      wafer.rot[1] = time * 0.0 + (t < 4.2 ? 0 : (t < 9.4 ? angLL + dAng * seg(t, 7.6, 8.6) : 0));
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Frame loop                                                        */
  /* ------------------------------------------------------------------ */
  let last = 0, t0 = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    const time = (now - t0) / 1000;

    state.explode += (state.explodeTarget - state.explode) * Math.min(1, dt * 9);
    if (Math.abs(state.explodeTarget - state.explode) < 0.0005) state.explode = state.explodeTarget;
    const pk = state.plasmaOn ? 1 : 0;
    state.plasma += (pk - state.plasma) * Math.min(1, dt * 3.4);
    if (state.plasma < 0.004) state.plasma = 0;

    if (state.autoRotate) { cam.yaw += dt * 0.24; camT.yaw = cam.yaw; }

    const k = 1 - Math.exp(-dt * 7.5);
    cam.yaw += (camT.yaw - cam.yaw) * k;
    cam.pitch += (camT.pitch - cam.pitch) * k;
    cam.dist += (camT.dist - cam.dist) * k;
    for (let i = 0; i < 3; i++) cam.target[i] += (camT.target[i] - cam.target[i]) * k;

    rstate.skin = state.skin; rstate.cutaway = state.cutaway; rstate.plasma = state.plasma; rstate.transfer = state.transfer; rstate.explode = state.explode; rstate.gen = state.gen; rstate.genCover = state.genCover;

    if (scene) {
      if (state.mode === 'chamber') applyExplode();
      else updateTransfer(time);
      R.render(time, { camera: cam, selected: state.selected, state: rstate });
    }
    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------------ */
  /*  Boot                                                              */
  /* ------------------------------------------------------------------ */
  buildScene();
  updateToggles();
  requestAnimationFrame((t) => { last = t; frame(t); });

  // expose for automated verification
  window.KIYODBG = {
    state, cam, camT, rstate,
    get scene() { return scene; },
    get renderer() { return R; },
    setVersion, setMode, selectPart, deselect, focusSelected, resetCamera, updateToggles,
    setSkin(v) { state.skin = v; state.genCover = v; updateToggles(); },
    setExplode(v) { state.explodeTarget = v; if (explodeEl) { explodeEl.value = Math.round(v * 100); explodeVal.textContent = Math.round(v * 100) + '%'; } },
    setPlasma(v) { state.plasmaOn = v; updateToggles(); },
    setTransfer(v) { state.transfer = v; updateToggles(); },
    setCutaway(v) { state.cutaway = v; updateToggles(); },
    setGen(v) { state.gen = v; KM.runtime.gen = v; updateToggles(); if (state.selected === 'biasgen' || state.selected === 'gencover') selectPart(state.selected); },
    setGenCover(v) { state.genCover = !!v; updateToggles(); if (state.selected === 'biasgen' || state.selected === 'gencover') selectPart(state.selected); }
  };
})();
