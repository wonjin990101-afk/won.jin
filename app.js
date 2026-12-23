/* SJPT 실전 연습 스튜디오 — PWA 앱 로직
   · 실제 마이크 녹음(getUserMedia + MediaRecorder)과 문항별 다시 듣기
   · 일본어 음성인식(ja-JP) 자막 + 안전한 폴백
   · 홈 화면 설치(PWA), 오프라인 캐시, 복사·공유 피드백 */
(function () {
  "use strict";

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };

  const KEY = {
    draft: (id) => "sjpt_draft_" + id,
    feedback: (id) => "sjpt_feedback_" + id,
    bookmark: (id) => "sjpt_bookmark_" + id,
    done: (id) => "sjpt_done_" + id,
    rate: (id) => "sjpt_rate_" + id,
    chunks: (id) => "sjpt_chunks_" + id,
    transcript: (id) => "sjpt_transcript_" + id,
    settings: "sjpt_settings",
    last: "sjpt_last_submission",
    session: "sjpt_session",
    installed: "sjpt_installed"
  };
  const SS = {
    get(k, d) { try { const v = sessionStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  };

  /* ── 전환 퍼널: 왕초보 SJPT 가이드 PDF (promotion-plan.md B-1~B-4) ── */
  const PROMO = {
    url: (medium) => "https://www.latpeed.com/products/oASq6?utm_source=pwa&utm_medium=" + medium,
    stripClosedKey: "sjpt_promo_strip_closed",
    cardSeenKey: "sjpt_promo_card_seen"
  };

  const IS_IOS = /iP(hone|ad|od)/.test(navigator.userAgent || "") ||
    (navigator.platform === "MacIntel" && (navigator.maxTouchPoints || 0) > 1);
  const IS_IOS_STANDALONE = IS_IOS && (navigator.standalone === true);

  const byId = {};
  QUESTIONS.forEach((q) => { byId[q.id] = q; });
  const ids = QUESTIONS.map((q) => q.id);

  /* ── 문제 은행 / 무작위 출제 ── */
  const POOLS = {};
  for (let p = 1; p <= 7; p++) POOLS[p] = QUESTIONS.filter((q) => q.part === p).map((q) => q.id);
  const DRAW = { 2: 4, 3: 5, 4: 5, 5: 4, 6: 3, 7: 1 };

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function getSeen() {
    try { return JSON.parse(localStorage.getItem("sjpt_seen") || "[]"); } catch (e) { return []; }
  }
  function setSeen(arr) {
    try { localStorage.setItem("sjpt_seen", JSON.stringify(arr.slice(-400))); } catch (e) {}
  }

  function pickBalanced(poolIds, n) {
    const seen = getSeen();
    const fresh = poolIds.filter((id) => seen.indexOf(id) < 0);
    const reset = fresh.length < n;
    const src = reset ? poolIds.slice() : fresh;
    const groups = {};
    src.forEach((id) => {
      const q = byId[id];
      const k = q.type || "plain";
      (groups[k] = groups[k] || []).push(id);
    });
    const keys = shuffle(Object.keys(groups));
    keys.forEach((k) => { groups[k] = shuffle(groups[k]); });
    const out = [];
    while (out.length < n) {
      let moved = false;
      for (let i = 0; i < keys.length && out.length < n; i++) {
        const g = groups[keys[i]];
        if (g && g.length) { out.push(g.shift()); moved = true; }
      }
      if (!moved) break;
    }
    setSeen((reset ? [] : seen).concat(out));
    return out;
  }

  function pickExam() {
    const list = POOLS[1].slice();
    [2, 3, 4, 5, 6, 7].forEach((p) => {
      list.push.apply(list, pickBalanced(POOLS[p], DRAW[p]));
    });
    return list;
  }

  /* ── 설정 ── */
  const settings = {
    showText: true, typing: true, sound: true,
    record: true, subtitle: true, autoClearRec: false
  };
  try { Object.assign(settings, JSON.parse(LS.get(KEY.settings, "{}"))); } catch (e) {}
  function saveSettings() { LS.set(KEY.settings, JSON.stringify(settings)); }

  /* ── 오디오 기반 ── */
  const speechAudio = new Audio();
  const fxAudio = new Audio();
  speechAudio.preload = "auto";
  fxAudio.preload = "auto";
  let unlocked = false;
  let actx = null;

  function getAudioContext() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { if (!actx) actx = new AC(); } catch (e) { return null; }
    return actx;
  }

  function unlockAudio() {
    /* 사용자 제스처 안에서 AudioContext·재생을 한 번 열어 둔다 (iOS/Android 정책) */
    try {
      const c = getAudioContext();
      if (c && c.state === "suspended") c.resume().catch(() => {});
      if (c) {
        const b = c.createBuffer(1, 1, 22050);
        const s = c.createBufferSource();
        s.buffer = b; s.connect(c.destination); s.start(0);
      }
    } catch (e) {}
    if (unlocked) return;
    unlocked = true;
    try {
      if (window.speechSynthesis && window.SpeechSynthesisUtterance) {
        const u = new SpeechSynthesisUtterance("");
        u.volume = 0;
        window.speechSynthesis.speak(u);
      }
    } catch (e) {}
    [speechAudio, fxAudio].forEach((a) => {
      try {
        a.volume = 0; a.src = "audio/beep_warn.mp3";
        const p = a.play();
        if (p && p.then) p.then(() => { a.pause(); a.currentTime = 0; a.volume = 1; }).catch(() => { a.volume = 1; });
        else { a.pause(); a.volume = 1; }
      } catch (e) {}
    });
  }
  document.addEventListener("pointerdown", unlockAudio, { once: true });
  document.addEventListener("touchstart", unlockAudio, { once: true, passive: true });

  function fx(name) {
    if (!settings.sound) return;
    try {
      fxAudio.src = "audio/beep_" + name + ".mp3";
      fxAudio.currentTime = 0;
      const p = fxAudio.play();
      if (p && p.catch) p.catch(() => {});
    } catch (e) {}
  }

  function playSpeech(src, onEnd, onFail) {
    try {
      speechAudio.pause();
      speechAudio.src = src;
      speechAudio.currentTime = 0;
      const p = speechAudio.play();
      if (p && p.catch) p.catch(() => { onFail && onFail(); });
      speechAudio.onended = () => { speechAudio.onended = null; onEnd && onEnd(); };
      speechAudio.onerror = () => { speechAudio.onerror = null; onFail && onFail(); };
    } catch (e) { onFail && onFail(); }
  }
  function stopSpeech() {
    try { speechAudio.onended = null; speechAudio.pause(); speechAudio.currentTime = 0; } catch (e) {}
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
  }

  /* ── 기기 내장 일본어 음성 ── */
  let ttsVoices = [];
  const ttsSupported = !!(window.speechSynthesis && window.SpeechSynthesisUtterance);
  function loadVoices() {
    if (!ttsSupported) return ttsVoices;
    try { ttsVoices = window.speechSynthesis.getVoices() || []; } catch (e) { ttsVoices = []; }
    return ttsVoices;
  }
  if (ttsSupported) {
    loadVoices();
    try { window.speechSynthesis.onvoiceschanged = loadVoices; } catch (e) {}
  }
  function jaVoice() {
    const vs = loadVoices();
    return vs.find((v) => /^ja[-_]?JP/i.test(v.lang)) || vs.find((v) => /^ja/i.test(v.lang)) || null;
  }
  function ttsReady() { return ttsSupported && !!jaVoice(); }

  function speakJa(text, onEnd, onFail) {
    if (!ttsSupported) { onFail && onFail("unsupported"); return; }
    const raw = String(text).split("。");
    const parts = raw.map((seg, i) => (i < raw.length - 1 ? seg.trim() + "。" : seg.trim())).filter(Boolean);
    let idx = 0;
    const sayNext = () => {
      if (idx >= parts.length) { onEnd && onEnd(); return; }
      const chunk = parts[idx++];
      const v = jaVoice();
      if (!v) { onFail && onFail("novoice"); return; }
      try {
        const u = new SpeechSynthesisUtterance(chunk);
        u.lang = "ja-JP";
        u.voice = v;
        u.rate = 0.92;
        let done = false;
        const finish = (ok) => {
          if (done) return; done = true; clearTimeout(guard);
          if (ok === false) { onFail && onFail("error"); return; }
          setTimeout(sayNext, 120);
        };
        const guard = setTimeout(() => finish(true), Math.min(12000, 2500 + chunk.length * 260));
        u.onend = () => finish(true);
        u.onerror = () => finish(false);
        window.speechSynthesis.speak(u);
      } catch (e) { onFail && onFail("error"); }
    };
    const run = () => { try { window.speechSynthesis.cancel(); } catch (e) {} sayNext(); };
    if (!loadVoices().length) {
      let waited = 0;
      const t = setInterval(() => {
        waited += 250;
        if (loadVoices().length || waited > 1600) { clearInterval(t); run(); }
      }, 250);
    } else run();
  }

  function playQuestion(q, onEnd, onFail) {
    if (q.audio) playSpeech(q.audio, onEnd, onFail);
    else speakJa(q.questionJa, onEnd, onFail);
  }

  /* ── 토스트 / 시트 ── */
  let toastTimer = null;
  function toast(msg) {
    const t = $("#toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2800);
  }
  function openSheet(html) {
    $("#sheet").innerHTML = html;
    $("#sheetBack").classList.add("open");
  }
  function closeSheet() { $("#sheetBack").classList.remove("open"); }
  $("#sheetBack").addEventListener("click", (e) => { if (e.target.id === "sheetBack" || e.target.dataset.close) closeSheet(); });

  /* ── 화면 전환 ── */
  const SCREENS = ["home", "parts", "notes", "bank", "orient", "exam", "result"];
  function syncTabHeight() {
    const tb = $(".tabbar");
    if (tb && tb.offsetHeight) document.documentElement.style.setProperty("--tabh", tb.offsetHeight + "px");
  }
  function show(name) {
    SCREENS.forEach((s) => { const el = $("#screen-" + s); if (el) el.classList.toggle("active", s === name); });
    const inApp = ["home", "parts", "notes", "bank"].indexOf(name) >= 0;
    const tb = $(".tabbar");
    if (tb) tb.style.display = inApp ? "" : "none";
    $$(".tabbar button").forEach((b) => b.setAttribute("aria-selected", b.dataset.tab === name ? "true" : "false"));
    document.body.setAttribute("data-screen", name);
    syncTabHeight();
    window.scrollTo({ top: 0 });
    if (name !== "exam" && window.__updatePending) { window.__updatePending = false; showUpdateBar(); }
  }

  /* ── 타이머 ── */
  const state = {
    mode: "exam", list: [], idx: 0, phase: "idle", sessionId: "",
    timer: null, endAt: 0, onClockDone: null, paused: false, pauseRemain: 0,
    warnDone: false, startedAt: 0, token: 0, manualEdit: false, live: false
  };

  function clearClock() { if (state.timer) { clearInterval(state.timer); state.timer = null; } }
  function startClock(sec, onDone) {
    clearClock();
    state.onClockDone = onDone;
    state.endAt = Date.now() + sec * 1000;
    state.paused = false;
    state.warnDone = false;
    state.timer = setInterval(clockTick, 100);
    clockTick();
  }
  function clockTick() {
    if (state.paused) return;
    const ms = state.endAt - Date.now();
    if (ms <= 0) {
      clearClock();
      paintClock(0);
      const cb = state.onClockDone; state.onClockDone = null;
      if (cb) cb();
      return;
    }
    paintClock(ms / 1000);
    if (state.phase === "answer" && ms <= 5000 && !state.warnDone) { state.warnDone = true; fx("warn"); }
  }
  function paintClock(secLeft) {
    const el = $("#exClock");
    if (!el) return;
    if (secLeft === null) { el.className = "clock dim"; el.innerHTML = "—"; return; }
    const s = Math.ceil(secLeft);
    el.className = "clock " + (s <= 5 ? "hurry" : "calm");
    el.innerHTML = s + "<small>초</small>";
  }
  function partQuestions(n) { return QUESTIONS.filter((q) => q.part === n); }

  /* ═══════════════════════════════════════════════
     녹음 엔진 (getUserMedia + MediaRecorder + IndexedDB)
     ═══════════════════════════════════════════════ */
  const REC = {
    supported: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder),
    stream: null, analyser: null, analyserData: null, analyserSrc: null,
    recorder: null, chunks: [], qid: null, key: null, startedAt: 0,
    state: "idle",            /* idle | recording | denied | unsupported | busy */
    tick: null, meterRaf: 0, meterCanvas: null, level: 0, silenceMs: 0,
    mem: new Map(), meta: [], urls: new Map(), failsafe: null,
    dbPromise: null, dbBroken: false, lastError: "", denied: false
  };

  function fmtDur(sec) {
    const s = Math.max(0, Math.round(Number(sec) || 0));
    const m = Math.floor(s / 60);
    return m > 0 ? m + ":" + String(s % 60).padStart(2, "0") : s + "초";
  }
  function fmtSize(bytes) {
    const b = Number(bytes) || 0;
    if (b < 1024) return b + " B";
    if (b < 1024 * 1024) return (b / 1024).toFixed(0) + " KB";
    return (b / 1024 / 1024).toFixed(1) + " MB";
  }

  function micErrorMessage(err) {
    const n = err && err.name;
    if (n === "NotAllowedError" || n === "SecurityError" || n === "PermissionDeniedError") {
      return "마이크 권한이 거부됐어요. 주소창 왼쪽 자물쇠(또는 ⋮ → 설정 → 사이트 설정)에서 마이크를 ‘허용’으로 바꾼 뒤 다시 시도해 주세요.";
    }
    if (n === "NotFoundError" || n === "DevicesNotFoundError" || n === "OverconstrainedError") {
      return "마이크를 찾지 못했어요. 이어폰 마이크를 연결하거나 다른 브라우저에서 열어 보세요.";
    }
    if (n === "NotReadableError" || n === "TrackStartError" || n === "AbortError") {
      return "다른 앱이 마이크를 사용 중이에요. 통화·녹음 앱을 닫고 다시 시도해 주세요.";
    }
    if (typeof window.isSecureContext !== "undefined" && !window.isSecureContext) {
      return "마이크는 HTTPS 주소에서만 쓸 수 있어요.";
    }
    if (!REC.supported) return "이 브라우저에서는 녹음이 지원되지 않아요. Android Chrome 최신 버전을 권장합니다.";
    return "마이크를 열지 못했어요. (" + (n || "unknown") + ")";
  }

  async function ensureMic() {
    if (!REC.supported) { REC.state = "unsupported"; throw Object.assign(new Error("unsupported"), { name: "NotSupportedError" }); }
    if (REC.stream && REC.stream.getAudioTracks().some((t) => t.readyState === "live")) return REC.stream;
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
        video: false
      });
    } catch (e) {
      /* 제약 조건을 지원하지 않는 기기는 기본 오디오로 한 번 더 시도 */
      if (e && (e.name === "OverconstrainedError" || e.name === "TypeError")) {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } else throw e;
    }
    REC.stream = stream;
    REC.state = "idle";
    REC.denied = false;
    REC.lastError = "";
    try {
      stream.getAudioTracks().forEach((t) => {
        t.addEventListener("ended", () => {
          if (REC.stream === stream) { REC.stream = null; if (state.phase === "answer") showRecHint("마이크가 끊겼어요. 다시 허용해 주세요."); }
        });
      });
    } catch (e) {}
    setupAnalyser(stream);
    return stream;
  }

  function setupAnalyser(stream) {
    try {
      const c = getAudioContext();
      if (!c) return;
      if (c.state === "suspended") c.resume().catch(() => {});
      if (REC.analyserSrc) { try { REC.analyserSrc.disconnect(); } catch (e) {} }
      REC.analyserSrc = c.createMediaStreamSource(stream);
      const an = c.createAnalyser();
      an.fftSize = 1024;
      an.smoothingTimeConstant = 0.55;
      REC.analyserSrc.connect(an);
      REC.analyser = an;
      REC.analyserData = new Uint8Array(an.fftSize);
    } catch (e) { REC.analyser = null; }
  }

  function micLevel() {
    if (!REC.analyser || !REC.analyserData) return 0;
    try {
      REC.analyser.getByteTimeDomainData(REC.analyserData);
      let peak = 0;
      const d = REC.analyserData;
      for (let i = 0; i < d.length; i++) {
        const v = Math.abs(d[i] - 128) / 128;
        if (v > peak) peak = v;
      }
      return Math.min(1, peak * 1.6);
    } catch (e) { return 0; }
  }

  function drawMeter(canvas, level, t) {
    if (!canvas || !canvas.getContext) return;
    const g = canvas.getContext("2d");
    if (!g) return;
    const w = canvas.width, h = canvas.height;
    g.clearRect(0, 0, w, h);
    const bars = 26, gap = 3;
    const bw = Math.max(2, (w - gap * (bars - 1)) / bars);
    for (let i = 0; i < bars; i++) {
      const wob = 0.35 + 0.65 * Math.abs(Math.sin(i * 0.71 + t / 240));
      const hh = Math.max(2, Math.min(h, h * level * wob * 1.5));
      const x = i * (bw + gap);
      g.fillStyle = level > 0.02 ? "#2fb59c" : "#8d93b5";
      g.globalAlpha = level > 0.02 ? 0.55 + 0.45 * wob : 0.35;
      const r = Math.min(bw / 2, 2);
      const y = (h - hh) / 2;
      g.beginPath();
      if (g.roundRect) g.roundRect(x, y, bw, hh, r); else g.rect(x, y, bw, hh);
      g.fill();
    }
    g.globalAlpha = 1;
  }

  function meterLoop() {
    const level = micLevel();
    REC.level = Math.max(level, REC.level * 0.7);
    if (REC.meterCanvas) drawMeter(REC.meterCanvas, REC.level, (typeof performance !== "undefined" ? performance.now() : Date.now()));
    if (REC.meterRaf) REC.meterRaf = requestAnimationFrame(meterLoop);
  }
  function startMeter(canvas) {
    REC.meterCanvas = canvas || $("#recMeter");
    stopMeter(true);
    REC.meterRaf = 1;
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(meterLoop);
    else REC.meterRaf = 0;
  }
  function stopMeter(keepCanvas) {
    REC.meterRaf = 0;
    if (!keepCanvas) {
      if (REC.meterCanvas) drawMeter(REC.meterCanvas, 0, 0);
      REC.meterCanvas = null;
    }
  }

  function recMime() {
    if (!window.MediaRecorder || !MediaRecorder.isTypeSupported) return "";
    const list = [
      "audio/webm;codecs=opus", "audio/webm",
      "audio/mp4;codecs=mp4a.40.2", "audio/mp4",
      "audio/ogg;codecs=opus", "audio/ogg"
    ];
    for (let i = 0; i < list.length; i++) {
      try { if (MediaRecorder.isTypeSupported(list[i])) return list[i]; } catch (e) {}
    }
    return "";
  }

  /* IndexedDB */
  function openDb() {
    if (REC.dbBroken) return Promise.reject(new Error("idb-off"));
    if (REC.dbPromise) return REC.dbPromise;
    REC.dbPromise = new Promise((res, rej) => {
      if (!window.indexedDB) { REC.dbBroken = true; return rej(new Error("no-indexeddb")); }
      let rq;
      try { rq = window.indexedDB.open("sjpt-pwa", 1); } catch (e) { REC.dbBroken = true; return rej(e); }
      rq.onupgradeneeded = () => {
        const db = rq.result;
        if (!db.objectStoreNames.contains("recs")) {
          const s = db.createObjectStore("recs", { keyPath: "key" });
          s.createIndex("ts", "ts");
        }
      };
      rq.onsuccess = () => res(rq.result);
      rq.onerror = () => { REC.dbBroken = true; rej(rq.error || new Error("idb-error")); };
      rq.onblocked = () => { rej(new Error("idb-blocked")); };
    });
    return REC.dbPromise;
  }

  function dbPut(rec) {
    return openDb().then((db) => new Promise((res, rej) => {
      let tx;
      try { tx = db.transaction("recs", "readwrite"); } catch (e) { return rej(e); }
      try { tx.objectStore("recs").put(rec); } catch (e) { return rej(e); }
      tx.oncomplete = () => res(true);
      tx.onerror = () => rej(tx.error);
      tx.onabort = () => rej(tx.error);
    })).catch(() => false);
  }

  function dbGet(key) {
    return openDb().then((db) => new Promise((res, rej) => {
      let rq;
      try { rq = db.transaction("recs", "readonly").objectStore("recs").get(key); } catch (e) { return rej(e); }
      rq.onsuccess = () => res(rq.result || null);
      rq.onerror = () => rej(rq.error);
    })).catch(() => null);
  }

  function dbClear() {
    return openDb().then((db) => new Promise((res) => {
      let tx;
      try { tx = db.transaction("recs", "readwrite"); } catch (e) { return res(false); }
      try { tx.objectStore("recs").clear(); } catch (e) { return res(false); }
      tx.oncomplete = () => res(true);
      tx.onerror = () => res(false);
    })).catch(() => false);
  }

  function dbDelete(key) {
    return openDb().then((db) => new Promise((res) => {
      let tx;
      try { tx = db.transaction("recs", "readwrite"); } catch (e) { return res(false); }
      try { tx.objectStore("recs").delete(key); } catch (e) { return res(false); }
      tx.oncomplete = () => res(true);
      tx.onerror = () => res(false);
    })).catch(() => false);
  }

  /* 한 문항의 녹음 목록 (백그라운드 복귀로 조각이 나뉜 경우 포함) */
  function recsFor(qid) {
    const base = sessionKey(qid);
    return REC.meta
      .filter((m) => m.key === base || m.key.indexOf(base + "~") === 0)
      .sort((a, b) => (a.ts || 0) - (b.ts || 0));
  }

  function releaseRecUrls() {
    REC.urls.forEach((u) => { try { URL.revokeObjectURL(u); } catch (e) {} });
    REC.urls.clear();
  }

  function recTotalSize() { return REC.meta.reduce((a, m) => a + (Number(m.size) || 0), 0); }

  function sessionKey(qid) { return (state.sessionId || "s") + "|" + qid; }

  async function saveRecording(key, qid, blob, dur) {
    const rec = { key, qid, session: state.sessionId || "", ts: Date.now(), dur: Math.round(dur * 10) / 10, size: blob.size, blob };
    /* 화면에는 즉시 반영하고, 저장소 쓰기는 뒤에서 (IndexedDB가 느리거나 막혀도 재생은 바로 된다) */
    REC.mem.set(key, rec);
    const oldUrl = REC.urls.get(key);
    if (oldUrl) { try { URL.revokeObjectURL(oldUrl); } catch (e) {} REC.urls.delete(key); }
    REC.meta = REC.meta.filter((m) => m.key !== key);
    REC.meta.unshift({ key, qid, session: rec.session, ts: rec.ts, dur: rec.dur, size: rec.size });
    /* 보관 상한: 최근 60개만 유지 */
    while (REC.meta.length > 60) {
      const drop = REC.meta.pop();
      if (drop) { REC.mem.delete(drop.key); dbDelete(drop.key); }
    }
    renderRecStore();
    const saved = await dbPut(rec);
    return saved === false ? Object.assign(rec, { persisted: false }) : rec;
  }

  async function getRecording(key) {
    if (REC.mem.has(key)) return REC.mem.get(key);
    const rec = await dbGet(key);
    if (rec) REC.mem.set(key, rec);
    return rec || null;
  }

  async function clearRecordings(quiet) {
    REC.mem.clear();
    REC.urls.forEach((u) => { try { URL.revokeObjectURL(u); } catch (e) {} });
    REC.urls.clear();
    REC.meta = [];
    await dbClear();
    renderRecStore();
    if (!quiet) toast("저장된 녹음을 모두 지웠습니다.");
  }

  async function loadRecMeta() {
    try {
      const db = await openDb();
      const out = await new Promise((res, rej) => {
        let rq;
        try { rq = db.transaction("recs", "readonly").objectStore("recs").openCursor(); } catch (e) { return rej(e); }
        const items = [];
        rq.onsuccess = () => {
          const c = rq.result;
          if (c) {
            const v = c.value || {};
            items.push({ key: v.key, qid: v.qid, session: v.session, dur: v.dur, size: v.size, ts: v.ts });
            c.continue();
          } else res(items);
        };
        rq.onerror = () => rej(rq.error);
      });
      REC.meta = out.sort((a, b) => (b.ts || 0) - (a.ts || 0));
    } catch (e) {
      REC.meta = Array.from(REC.mem.values()).map((r) => ({ key: r.key, qid: r.qid, session: r.session, dur: r.dur, size: r.size, ts: r.ts }));
    }
    renderRecStore();
  }

  function recUrl(key, rec) {
    if (REC.urls.has(key)) return REC.urls.get(key);
    try {
      const url = URL.createObjectURL(rec.blob);
      REC.urls.set(key, url);
      return url;
    } catch (e) { return ""; }
  }

  /* ── 녹음 UI ── */
  function showRecPanel() {
    const p = $("#recPanel");
    if (p) p.hidden = false;
    paintRecState();
  }
  function hideRecPanelSoon() {
    const p = $("#recPanel");
    if (p) p.hidden = true;
    const live = $("#liveJp");
    if (live) { live.hidden = true; live.textContent = ""; }
  }
  function paintRecState() {
    const dot = $("#recDot"), label = $("#recLabel"), time = $("#recTime"), hint = $("#recHint");
    const on = REC.state === "recording";
    if (dot) dot.classList.toggle("on", on);
    if (label) {
      if (!settings.record) label.textContent = "녹음 꺼짐 · 설정에서 켤 수 있어요";
      else if (REC.state === "denied") label.textContent = "마이크 권한이 없어 녹음하지 못해요";
      else if (REC.state === "unsupported") label.textContent = "이 브라우저는 녹음을 지원하지 않아요";
      else if (on) label.textContent = "답변 녹음 중 — 결과에서 다시 들을 수 있어요";
      else label.textContent = "녹음 대기";
    }
    if (time && !on) time.textContent = "0.0s";
    if (hint && !on && REC.state === "denied") hint.textContent = micErrorMessage({ name: "NotAllowedError" });
  }
  function showRecHint(msg, act, label) {
    const h = $("#recHint");
    if (!h) return;
    h.innerHTML = esc(msg || "") + (act ? ` <button class="link-btn" data-act="${act}">${esc(label || "자막 끄기")}</button>` : "");
  }
  function showLiveJp(text, interim) {
    const el = $("#liveJp");
    if (!el) return;
    if (!text) { el.hidden = true; el.textContent = ""; return; }
    el.hidden = false;
    el.innerHTML = '<span class="lj-tag">音声認識</span>' + esc(text) + (interim ? '<span class="lj-interim"> …</span>' : "");
  }

  function startRecTimer() {
    stopRecTimer();
    REC.tick = setInterval(() => {
      if (REC.state !== "recording" || !REC.startedAt) return;
      const sec = (now() - REC.startedAt) / 1000;
      const t = $("#recTime");
      if (t) t.textContent = sec.toFixed(1) + "s";
      /* 3초 이상 무음이면 힌트 */
      if (micLevel() < 0.015) {
        REC.silenceMs += 100;
        if (REC.silenceMs > 3000 && !REC.silenceWarned) {
          REC.silenceWarned = true;
          if (SUB.active && settings.subtitle) {
            showRecHint("소리가 감지되지 않아요. 자막과 녹음을 함께 켜면 일부 기기에서 마이크가 충돌합니다.", "sr-off");
          } else {
            showRecHint("소리가 거의 감지되지 않아요. 마이크가 음소거됐는지, 이어폰 마이크가 입 가까이에 있는지 확인해 보세요.");
          }
        }
      } else {
        REC.silenceMs = 0;
        if (REC.silenceWarned) { REC.silenceWarned = false; showRecHint(""); }
      }
    }, 100);
  }
  function stopRecTimer() { if (REC.tick) { clearInterval(REC.tick); REC.tick = null; } }
  function now() { return (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now(); }

  async function startAnswerRecording(q, isResume) {
    if (!settings.record) { REC.state = "idle"; showRecPanel(); return; }
    if (!REC.supported) { REC.state = "unsupported"; showRecPanel(); return; }
    /* 한 번 거부된 권한은 브라우저가 다시 묻지 않으므로 문항마다 조용히 실패하지 않게 한다 */
    if (REC.denied) {
      REC.state = "denied"; showRecPanel();
      showRecHint(micErrorMessage({ name: "NotAllowedError" }), "mic-permission", "권한 다시 요청");
      return;
    }
    stopAnswerRecording(true);
    let stream;
    try {
      stream = await ensureMic();
    } catch (e) {
      REC.state = (e && e.name === "NotAllowedError") ? "denied" : "idle";
      if (e && e.name === "NotAllowedError") REC.denied = true;
      REC.lastError = micErrorMessage(e);
      showRecPanel();
      showRecHint(REC.lastError, "mic-permission", "권한 다시 요청");
      if (REC.state === "denied") toast("마이크 권한이 없어 녹음 없이 진행합니다.");
      return;
    }
    if (!stream) return;
    const token = state.token;
    const mime = recMime();
    let r;
    try {
      r = mime ? new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 64000 }) : new MediaRecorder(stream);
    } catch (e) {
      try { r = new MediaRecorder(stream); }
      catch (e2) { REC.state = "idle"; toast("녹음기를 시작하지 못했어요."); return; }
    }
    const chunks = [];
    const startedAt = now();
    REC.chunks = chunks;
    REC.recorder = r;
    REC.startedAt = startedAt;
    REC.qid = q.id;
    /* 백그라운드 복귀로 다시 시작한 조각은 앞 녹음을 덮어쓰지 않도록 별도 키로 저장 */
    const baseKey = sessionKey(q.id);
    const hasPrev = REC.mem.has(baseKey) || REC.meta.some((m) => m.key === baseKey || m.key.indexOf(baseKey + "~") === 0);
    const recKey = isResume && hasPrev ? baseKey + "~" + Date.now().toString(36) : baseKey;
    REC.key = recKey;
    REC.silenceMs = 0;
    REC.silenceWarned = false;
    r.ondataavailable = (ev) => { const d = ev.data; if (d && (d.size || d.byteLength)) chunks.push(d); };
    r.onstop = () => finalizeRecording(q.id, recKey, q, token, chunks, startedAt, r.mimeType || mime);
    r.onerror = () => { showRecHint("녹음 중 오류가 발생했어요."); };
    /* iOS Safari는 timeslice를 주면 mp4 헤더가 깨져 재생 길이가 0초가 되는 경우가 있어 한 번에 받는다 */
    try { if (IS_IOS) r.start(); else r.start(300); } catch (e) { REC.recorder = null; return; }
    REC.state = "recording";
    showRecPanel();
    startMeter($("#recMeter"));
    startRecTimer();
    clearTimeout(REC.failsafe);
    /* 답변 시간 + 5초에서 강제 종료 (타이머가 멈춰도 녹음이 계속되지 않도록) */
    REC.failsafe = setTimeout(() => {
      if (REC.recorder === r && r.state === "recording") stopAnswerRecording();
    }, (Number(q.speakSec) + 5) * 1000);
  }

  function stopAnswerRecording(silent) {
    clearTimeout(REC.failsafe);
    REC.failsafe = null;
    const r = REC.recorder;
    if (!r) { stopRecTimer(); stopMeter(); return; }
    if (r.state === "recording" || r.state === "paused") {
      try { r.stop(); } catch (e) { try { r.requestData(); } catch (e2) {} }
    }
    REC.recorder = null;
    if (!silent) { REC.state = "idle"; }
    stopRecTimer();
    stopMeter();
  }

  async function finalizeRecording(qid, key, q, token, chunks, startedAt, fallbackMime) {
    const dur = Math.max(0, (now() - (startedAt || now())) / 1000);
    REC.startedAt = 0;
    if (!chunks.length) { REC.state = "idle"; paintRecState(); return; }
    /* iOS Safari는 chunks[0].type이 빈 문자열로 오는 경우가 있어 녹음기 mimeType → 플랫폼 기본값 순으로 폴백 */
    const type = (chunks[0] && chunks[0].type) || fallbackMime || (IS_IOS ? "audio/mp4" : "audio/webm");
    let blob;
    try { blob = new Blob(chunks, { type }); } catch (e) { return; }
    if (blob.size < 1500) { REC.state = "idle"; paintRecState(); return; } /* 0.1초짜리 빈 조각은 버림 */
    REC.state = "idle";
    paintRecState();
    await saveRecording(key, qid, blob, dur);
    if (state.token === token && state.phase === "transition") {
      showRecHint("녹음 저장됨 · " + fmtDur(dur) + " — 결과 리포트에서 바로 들어 볼 수 있어요.");
    }
  }

  function ulockRelease() {
    if (REC.stream) {
      try { REC.stream.getTracks().forEach((t) => t.stop()); } catch (e) {}
      REC.stream = null;
    }
    stopMeter();
    stopRecTimer();
    REC.state = "idle";
  }

  /* ═══════════════════════════════════════════════
     일본어 음성인식 자막 (지원 안 되면 조용히 녹음만)
     ═══════════════════════════════════════════════ */
  const SUB = {
    supported: !!(window.SpeechRecognition || window.webkitSpeechRecognition),
    rec: null, active: false, qid: null, final: "", interim: "",
    blocked: false, token: 0, warned: false, autoFill: false,
    restarts: 0, restartTimer: null
  };
  const SUB_MAX_RESTARTS = 3;
  const SUB_RESTART_DELAY = 600;

  function startSubtitles(q) {
    stopSubtitles();
    SUB.restarts = 0;
    SUB.final = state.mode === "practice" ? LS.get(KEY.transcript(q.id), "") : "";
    SUB.interim = "";
    SUB.qid = q.id;
    SUB.autoFill = !!(settings.typing && !state.manualEdit && ($("#exAnswer") || {}).value === "");
    if (!settings.subtitle || !SUB.supported || SUB.blocked) {
      if (SUB.final) showLiveJp(SUB.final, false);
      return;
    }
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    let r;
    try { r = new Ctor(); } catch (e) { return; }
    SUB.rec = r;
    SUB.active = true;
    const token = ++SUB.token;
    let networkFails = 0;
    r.lang = "ja-JP";
    r.continuous = true;
    r.interimResults = true;
    r.maxAlternatives = 1;
    r.onresult = (ev) => {
      if (SUB.token !== token) return;
      let interim = "";
      try {
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const res = ev.results[i];
          const txt = res[0] && res[0].transcript ? res[0].transcript.trim() : "";
          if (!txt) continue;
          if (res.isFinal) {
            SUB.final = (SUB.final ? SUB.final.replace(/\s+$/, "") + " " : "") + txt;
          } else interim += txt;
        }
      } catch (e) {}
      SUB.interim = interim;
      const shown = (SUB.final + (interim ? " " + interim : "")).trim();
      showLiveJp(shown, !!interim);
      if (SUB.final) LS.set(KEY.transcript(q.id), SUB.final);
      if (SUB.autoFill && SUB.final) autoFillAnswer(q, SUB.final);
    };
    r.onerror = (ev) => {
      const err = ev && ev.error;
      if (err === "not-allowed" || err === "service-not-allowed") {
        SUB.blocked = true; SUB.active = false;
        if (!SUB.warned) { SUB.warned = true; toast("음성인식 권한이 없어 자막 없이 녹음만 합니다."); }
      } else if (err === "network") {
        networkFails += 1;
        if (networkFails >= 2) { SUB.blocked = true; SUB.active = false; toast("음성인식 연결이 불안정해 자막을 끕니다. 녹음은 계속됩니다."); }
      } else if (err === "language-not-supported") {
        SUB.blocked = true; SUB.active = false;
      } else if (err === "audio-capture") {
        /* 마이크를 녹음기가 점유한 경우 — 재시작하면 시작 효과음만 반복되므로 이번 판은 포기 */
        SUB.blocked = true; SUB.active = false;
        if (!SUB.warned) { SUB.warned = true; toast("마이크가 녹음 중이라 자막을 켤 수 없어요. 녹음은 계속됩니다."); }
      }
      /* no-speech · aborted 는 조용히 무시 */
    };
    r.onend = () => {
      if (SUB.token !== token) return;
      SUB.active = false;
      if (state.phase !== "answer" || !settings.subtitle || SUB.blocked) return;
      if (SUB.restarts >= SUB_MAX_RESTARTS) { SUB.blocked = true; return; }
      SUB.restarts += 1;
      /* 즉시 재시작하면 Android에서 시작 효과음이 반복되므로 600ms 백오프 + 최대 3회 */
      clearTimeout(SUB.restartTimer);
      SUB.restartTimer = setTimeout(() => {
        if (state.phase === "answer" && !SUB.blocked && settings.subtitle) {
          try { r.start(); SUB.active = true; } catch (e) { SUB.blocked = true; }
        }
      }, SUB_RESTART_DELAY);
    };
    try { r.start(); } catch (e) { SUB.active = false; }
  }

  function stopSubtitles() {
    SUB.token += 1;
    clearTimeout(SUB.restartTimer);
    SUB.restartTimer = null;
    const r = SUB.rec;
    SUB.rec = null;
    SUB.active = false;
    if (r) {
      try { r.onend = null; r.onresult = null; r.onerror = null; r.abort(); } catch (e) {}
    }
  }

  function autoFillAnswer(q, text) {
    const ta = $("#exAnswer");
    if (!ta || ta.disabled || !settings.typing || state.manualEdit) return;
    ta.value = text;
    try { LS.set(KEY.draft(q.id), text); } catch (e) {}
    const c = $("#exCount");
    if (c) c.textContent = text.length + "자";
  }

  /* ── 홈 렌더 ── */
  function renderHome() {
    const doneCount = ids.filter((id) => LS.get(KEY.done(id))).length;
    if ($("#homeDone")) $("#homeDone").textContent = doneCount;
    if ($("#homeTotal")) $("#homeTotal").textContent = ids.length;
    if ($("#bankSize")) $("#bankSize").textContent = ids.length;

    const sess = readSession();
    const banner = $("#resumeBanner");
    if (banner) {
      if (sess && sess.idx > 0 && sess.idx < sess.list.length) {
        banner.hidden = false;
        banner.innerHTML = `<div class="card" style="border-left:3px solid var(--emerald)">
          <h2>이어서 하기</h2>
          <div class="sub">${sess.mode === "exam" ? "실전 모의고사" : "파트별 연습"} · ${sess.idx + 1}번째 문항(${byId[sess.list[sess.idx]].part}부)부터</div>
          <div class="toolbar" style="margin:10px 0 0">
            <button class="btn primary small" data-act="resume">이어서 하기</button>
            <button class="btn ghost small" data-act="discard">새로 시작</button>
          </div></div>`;
      } else banner.hidden = true;
    }

    if ($("#homeSettings")) {
      $("#homeSettings").innerHTML = `
        <div class="switch-row">
          <div class="label"><b>질문 텍스트 표시</b><span>${settings.showText ? "실제 시험과 동일 — 4·5·6부는 일본어 질문이 화면에 나옵니다" : "숨김 — 음성만 듣고 답합니다(더 어려운 모드)"}</span></div>
          <button class="toggle" role="switch" aria-checked="${settings.showText}" data-toggle="showText" aria-label="질문 텍스트 표시"></button>
        </div>
        <div class="switch-row">
          <div class="label"><b>답변 받아쓰기 사용</b><span>${settings.typing ? "답변 시간에 자막·타이핑으로 기록" : "말하기 우선 — 기록 없이 시험처럼 진행"}</span></div>
          <button class="toggle" role="switch" aria-checked="${settings.typing}" data-toggle="typing" aria-label="답변 받아쓰기 사용"></button>
        </div>
        <div class="switch-row">
          <div class="label"><b>내 답변 녹음</b><span>${settings.record ? "답변하는 동안 마이크로 녹음해 결과에서 다시 듣습니다" : "녹음 안 함"}</span></div>
          <button class="toggle" role="switch" aria-checked="${settings.record}" data-toggle="record" aria-label="내 답변 녹음"></button>
        </div>
        <div class="switch-row">
          <div class="label"><b>일본어 음성인식 자막</b><span>${SUB.supported ? (settings.subtitle ? "말한 일본어를 실시간 자막으로 받아 적습니다 · 일부 Android 기기에서 녹음과 충돌하면 시험 중 ‘자막 끄기’로 전환하세요" : "자막 없이 녹음만") : "이 브라우저는 음성인식을 지원하지 않아 녹음만 합니다"}</span></div>
          <button class="toggle" role="switch" aria-checked="${settings.subtitle}" data-toggle="subtitle" aria-label="음성인식 자막" ${SUB.supported ? "" : "disabled"}></button>
        </div>
        <div class="switch-row">
          <div class="label"><b>신호음·안내 음성</b><span>${settings.sound ? "삐 신호음과 파트 안내를 재생합니다" : "무음"}</span></div>
          <button class="toggle" role="switch" aria-checked="${settings.sound}" data-toggle="sound" aria-label="신호음"></button>
        </div>
        <div class="switch-row">
          <div class="label"><b>새 시험 때 이전 녹음 정리</b><span>${settings.autoClearRec ? "새 모의고사를 시작할 때 저장된 녹음을 지웁니다" : "보관 — 직접 지울 수 있어요"}</span></div>
          <button class="toggle" role="switch" aria-checked="${settings.autoClearRec}" data-toggle="autoClearRec" aria-label="이전 녹음 정리"></button>
        </div>
        <div class="sub" style="margin-top:8px">${ttsReady() ? "확장 문항 음성: 이 기기의 일본어 음성으로 재생" : "확장 문항 음성: 이 기기에는 일본어 음성이 없어 질문을 텍스트로 표시합니다"}</div>`;
    }

    if ($("#partList")) {
      $("#partList").innerHTML = PARTS.map((p) => {
        const qs = partQuestions(p.n);
        const done = qs.filter((q) => LS.get(KEY.done(q.id))).length;
        const pct = Math.round((done / qs.length) * 100);
        return `<button class="part-card ${done === qs.length ? "done-all" : ""}" data-act="part" data-part="${p.n}">
          <span class="no">${p.n}</span>
          <span class="info">
            <b>제${p.n}부 · ${p.ko}</b>
            <span>${p.ja} · ${qs.length}문항 · 준비 ${p.prep}초 / 답변 ${p.speak}초</span>
            <span class="mini-bar"><i style="width:${pct}%"></i></span>
          </span>
          <span class="done">${done === qs.length ? "완료 ✓" : `<span class="pct">${done}/${qs.length}</span>`}</span>
        </button>`;
      }).join("");
    }

    renderInstallCard();
    renderRecStore();
  }

  /* ── 녹음 보관함 카드 ── */
  function renderRecStore() {
    const el = $("#recStoreCard");
    if (!el) return;
    const n = REC.meta.length;
    el.innerHTML = `<h2>🎧 녹음 보관함</h2>
      <div class="sub">${n ? `저장된 답변 녹음 <b class="mono">${n}</b>개 · <b class="mono">${fmtSize(recTotalSize())}</b> · 최근 60개까지 보관` : "아직 녹음이 없습니다. 시험을 시작하면 답변이 자동으로 녹음되고, 결과 리포트에서 다시 들을 수 있어요."}</div>
      <div class="sub" style="margin-top:6px">${REC.supported ? (REC.state === "denied" ? "⚠ 마이크 권한이 꺼져 있습니다. 주소창 자물쇠에서 허용해 주세요." : "마이크는 시험 중에만 켜지고, 끝나면 자동으로 꺼집니다.") : "⚠ 이 브라우저는 녹음을 지원하지 않습니다(HTTPS + Android Chrome 권장)."}</div>
      <div class="toolbar" style="margin:10px 0 0">
        <button class="btn small ghost" data-act="clear-recs" ${n ? "" : "disabled"}>모두 지우기</button>
        <button class="btn small ghost" data-act="mic-check">마이크 점검</button>
      </div>`;
  }

  /* ── PWA 설치 ── */
  let deferredPrompt = null;
  function isStandalone() {
    try {
      return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
        window.matchMedia("(display-mode: minimal-ui)").matches ||
        window.navigator.standalone === true;
    } catch (e) { return false; }
  }
  function renderInstallCard() {
    const el = $("#installCard");
    if (!el) return;
    if (isStandalone()) { el.hidden = true; return; }
    el.hidden = false;
    const canPrompt = !!deferredPrompt;
    el.innerHTML = `<div class="ic-top"><span class="ic-ico">📲</span>
        <div><b>앱처럼 설치해서 쓰기</b>
        <span>홈 화면에 추가하면 주소창 없이 전체 화면으로 열려 실제 시험장과 비슷해집니다. 오프라인에서도 문제와 음성이 열려요.</span></div></div>
      <div class="toolbar" style="margin:10px 0 0">
        ${canPrompt ? '<button class="btn primary small" data-act="install">지금 설치</button>' : ""}
        <button class="btn ${canPrompt ? "ghost" : "primary"} small" data-act="install-guide">설치 방법 보기</button>
      </div>`;
  }

  async function doInstall() {
    if (!deferredPrompt) { showInstallGuide(); return; }
    const ev = deferredPrompt;
    deferredPrompt = null;
    try {
      ev.prompt();
      const choice = await ev.userChoice;
      if (choice && choice.outcome === "accepted") toast("홈 화면에 설치했어요!");
      else toast("언제든 ‘설치 방법 보기’에서 다시 설치할 수 있어요.");
    } catch (e) { showInstallGuide(); }
    renderInstallCard();
  }

  function showInstallGuide() {
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    openSheet(`<h5>📲 홈 화면에 앱으로 설치</h5>
      ${ios ? `<ul>
        <li>Safari로 이 페이지를 엽니다.</li>
        <li>아래쪽 <b>공유</b> 버튼(□↑)을 누릅니다.</li>
        <li><b>홈 화면에 추가</b>를 고르고 <b>추가</b>를 누릅니다.</li>
      </ul>` : `<ul>
        <li>Chrome으로 이 페이지를 엽니다(HTTPS 주소).</li>
        <li>오른쪽 위 <b>⋮</b> 메뉴를 누릅니다.</li>
        <li><b>홈 화면에 추가</b> 또는 <b>앱 설치</b>를 고르고 <b>설치</b>를 누릅니다.</li>
        <li>설치 후 홈 화면의 <b>SJPT 연습</b> 아이콘으로 바로 시작합니다.</li>
      </ul>`}
      <p>설치하면 주소창이 사라지고, 한 번 열어 둔 문제·음성은 오프라인에서도 열립니다.</p>
      <div class="row"><button class="btn primary" data-close="1">확인</button></div>`);
  }

  /* ── 파트 목록 화면 ── */
  function renderParts() {
    const total = ids.length;
    if ($("#partsList")) {
      $("#partsList").innerHTML = PARTS.map((p) => {
        const qs = partQuestions(p.n);
        const done = qs.filter((q) => LS.get(KEY.done(q.id))).length;
        return `<div class="card">
          <div style="display:flex;align-items:center;gap:10px">
            <span class="no" style="width:34px;height:34px;border-radius:8px;background:var(--paper);border:1px solid var(--line-strong);display:grid;place-items:center;font-family:'JetBrains Mono',monospace;font-weight:700">${p.n}</span>
            <div style="flex:1;min-width:0">
              <h2>${p.ko}</h2>
              <div class="sub">${p.ja} · 준비 ${p.prep}초 / 답변 ${p.speak}초 · 문제 은행 <b class="mono">${qs.length}</b>문항</div>
            </div>
          </div>
          <p class="sub" style="margin-top:9px">${p.tip}</p>
          <div class="toolbar" style="margin:11px 0 0">
            <button class="btn primary small" data-act="part" data-part="${p.n}">랜덤 순서로 연습</button>
            <button class="btn ghost small" data-act="part-seq" data-part="${p.n}">순서대로 연습</button>
            <button class="btn ghost small" data-act="part-list" data-part="${p.n}">문항 보기</button>
          </div>
          <div class="sub" style="margin-top:8px">${p.n === 1 ? "공식 고정 4문항" : `이 파트에서 ${DRAW[p.n]}문항이 모의고사에 출제됩니다`} · 완료 ${done}/${qs.length}</div>
        </div>`;
      }).join("");
    }
    if ($("#bankTotal")) $("#bankTotal").textContent = total;
    renderBankFilter(0);
  }

  function renderBankFilter(active) {
    const el = $("#bankFilter");
    if (!el) return;
    const parts = [0, 1, 2, 3, 4, 5, 6, 7];
    el.innerHTML = parts.map((n) => `<button class="btn small ${n === active ? "primary" : ""}" data-act="bank-filter" data-part="${n}">${n === 0 ? "전체" : n + "부"}</button>`).join("");
  }

  /* ── 문제 은행 전체 보기 ── */
  function renderBank(partFilter) {
    const f = partFilter || 0;
    renderBankFilter(f);
    if ($("#bankList")) {
      $("#bankList").innerHTML = PARTS.filter((p) => !f || p.n === f).map((p) => {
        const qs = partQuestions(p.n);
        return `<div class="section-label">제${p.n}부 ${p.ko} · ${qs.length}문항</div>
          <div class="card" style="padding:4px 14px">
            ${qs.map((q) => `<button class="note-item" style="display:block;width:100%;text-align:left;background:none;border:0;border-bottom:1px solid var(--line);color:inherit;padding:10px 0" data-act="open-q" data-qid="${q.id}">
              <div class="row1"><span class="badge">${q.no}</span>
                <span class="q">${esc(q.questionJa).slice(0, 46)}${q.questionJa.length > 46 ? "…" : ""}</span></div>
              <div class="sub" style="font-size:11px">${LS.get(KEY.done(q.id)) ? "✓ 학습함 · " : ""}${q.audio ? "음성 mp3" : "기기 음성/TTS"}${LS.get(KEY.transcript(q.id)) ? " · 자막 기록 있음" : ""}</div>
            </button>`).join("")}
          </div>`;
      }).join("");
    }
  }

  /* ── 세션 ── */
  function readSession() {
    try { return JSON.parse(LS.get(KEY.session, "null")); } catch (e) { return null; }
  }
  function saveSession() {
    LS.set(KEY.session, JSON.stringify({ mode: state.mode, list: state.list, idx: state.idx, sessionId: state.sessionId }));
  }
  function newSessionId() { return "s" + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36); }

  function startExam(resume) {
    unlockAudio();
    releaseRecUrls();
    if (!resume && settings.autoClearRec && REC.meta.length) clearRecordings(true);
    const sess = resume ? readSession() : null;
    state.mode = "exam";
    state.list = sess && sess.list && sess.list.length ? sess.list : pickExam();
    state.idx = sess ? Math.min(sess.idx, state.list.length - 1) : 0;
    state.sessionId = (sess && sess.sessionId) || newSessionId();
    state.startedAt = Date.now();
    show("orient");
    renderOrient(!!sess);
  }

  function renderOrient(resume) {
    const body = $("#orientBody");
    if (!body) return;
    const micState = !REC.supported ? "unsupported" : (REC.state === "denied" ? "denied" : "ok");
    body.innerHTML = `
      <div class="notice">
        <h3>오리엔테이션 — 실제 시험과 같은 순서</h3>
        <p>실제 SJPT는 오리엔테이션(약 20분)에서 시험 방식 안내 → 헤드셋·마이크 테스트 → 샘플 문제를 진행한 뒤 본 시험(약 30분)으로 이어집니다. 여기서는 안내 음성 확인과 <b>실제 마이크 녹음 테스트</b>로 그 과정을 대신합니다.</p>
        <p class="jp-line">「これから、日本語スピーキングテスト、SJPTの練習を始めます。」</p>
      </div>
      <div class="card">
        <h2>1. 음성 확인</h2>
        <div class="sub">실제 시험의 헤드셋 테스트 자리입니다. 안내 음성이 들리는지 확인하세요. (이어폰 권장)</div>
        <div class="toolbar" style="margin:10px 0 0">
          <button class="btn small" data-act="orient-play">🔊 안내 음성 듣기</button>
          <button class="btn small ghost" data-act="orient-full">전체 안내 듣기</button>
        </div>
      </div>
      <div class="card">
        <h2>2. 마이크 테스트 <span class="tag-live">실제 녹음</span></h2>
        <div class="sub">3초 동안 일본어로 말해 보고, 바로 들어 보세요. 시험에서는 답변하는 동안 계속 녹음됩니다.</div>
        <div class="mic-test">
          <div class="level-wrap"><canvas id="micMeter" class="level" width="320" height="44"></canvas></div>
          <div class="toolbar" style="margin:8px 0 0">
            <button class="btn primary small" data-act="mic-record" ${micState === "unsupported" ? "disabled" : ""}>🎙 3초 녹음</button>
            <button class="btn small ghost" data-act="mic-play" disabled>▶ 내 목소리 듣기</button>
            <button class="btn small ghost" data-act="mic-permission" ${micState === "unsupported" ? "disabled" : ""}>권한 다시 요청</button>
          </div>
          <div class="mic-result" id="micResult">${micState === "unsupported" ? (IS_IOS_STANDALONE ? "iOS 홈 화면 앱에서는 마이크가 막히는 경우가 있어요. Safari로 같은 주소를 열어 주세요." : "이 브라우저에서는 녹음이 지원되지 않아요. Android Chrome 최신 버전(HTTPS)에서 열어 주세요.") : micState === "denied" ? "⚠ 마이크 권한이 거부되어 있습니다. 자물쇠 → 마이크 → 허용으로 바꾼 뒤 ‘권한 다시 요청’을 눌러 주세요." : "‘3초 녹음’을 누르면 마이크 권한을 묻습니다. 허용하면 실제 목소리가 녹음되고, 시험 후 문항별로 다시 들을 수 있어요."}</div>
        </div>
      </div>
      <div class="card">
        <h2>3. 이번 응시 설정</h2>
        <div class="sub">질문 텍스트: ${settings.showText ? "실제와 동일(4·5·6부 표시)" : "숨김"} · 답변 기록: ${settings.typing ? "받아쓰기 사용" : "말하기만"} · 녹음: ${settings.record ? "켜짐" : "꺼짐"} · 자막: ${settings.subtitle && SUB.supported ? "켜짐" : "꺼짐/미지원"} · 신호음: ${settings.sound ? "켜짐" : "꺼짐"}</div>
        <div class="sub" style="margin-top:6px">바꾸려면 홈으로 돌아가 설정을 조정하세요.</div>
      </div>
      <button class="btn primary wide" data-act="exam-begin" style="margin-bottom:8px">${resume ? "이어서 시험 시작" : "시험 시작 (26문항 · 약 18분)"}</button>
      <button class="btn ghost wide" data-act="orient-skip">안내 건너뛰고 바로 시작</button>`;
  }

  /* ── 시험 화면 ── */
  function currentQ() { return byId[state.list[state.idx]]; }

  function beginExam() {
    unlockAudio();
    requestWakeLock();
    /* 사용자 제스처 안에서 마이크 권한을 미리 요청 (첫 문항에서 끊기지 않게) */
    if (settings.record && REC.supported) {
      ensureMic().catch((e) => {
        REC.state = (e && e.name === "NotAllowedError") ? "denied" : "idle";
        toast("마이크를 열지 못했습니다 · 녹음 없이 진행합니다.");
      });
    }
    let moved = false;
    const go = () => { if (moved) return; moved = true; show("exam"); buildQuestion(true); };
    if (settings.sound) { playSpeech("audio/start.mp3", go, go); setTimeout(go, 6000); }
    else go();
  }

  function buildQuestion(playIntro) {
    const q = currentQ();
    state.token = (state.token || 0) + 1;
    const token = state.token;
    const p = PARTS[q.part - 1];
    state.phase = "intro";
    state.manualEdit = false;
    clearClock();
    stopSpeech();
    stopAnswerRecording(true);
    stopSubtitles();
    hideRecPanelSoon();
    paintClock(null);
    REC.state = "idle";
    if ($("#exPart")) $("#exPart").textContent = `제${p.n}부 ${p.ko}`;
    if ($("#exNo")) $("#exNo").textContent = `${state.idx + 1} / ${state.list.length}`;
    if ($("#exProgress")) {
      $("#exProgress").style.width = (state.idx / state.list.length) * 100 + "%";
      $("#exProgress").className = "";
    }
    if ($("#exStage")) $("#exStage").className = "stage listen";
    if ($("#exStageText")) $("#exStageText").textContent = "준비";
    if ($("#exRec")) $("#exRec").classList.remove("on");

    /* 일러스트 (art.js → art2.js 순서로 찾아 폴백) */
    let artSvg = "";
    try {
      artSvg = (q.art && ((window.SJPT_ART && window.SJPT_ART(q.art)) || (window.SJPT_ART2 && window.SJPT_ART2(q.art)))) || "";
    } catch (e) { artSvg = ""; }
    if ($("#exArt")) {
      $("#exArt").innerHTML = artSvg ? `<div class="art-wrap tapable" data-act="zoom" data-art="${q.art}">${artSvg}<span class="zoom-hint">탭하면 크게</span></div>` : "";
    }
    if ($("#exIntroBox")) $("#exIntroBox").innerHTML = "";

    const showJa = state.mode === "practice" || (settings.showText && q.part >= 4);
    if ($("#exQText")) {
      $("#exQText").innerHTML = showJa ? `<div class="qtext" id="qTextBox">
        <div class="tag">${q.part === 7 ? "지시문" : "질문"}</div>
        <div class="ja">${q.questionJa}</div>
        <div class="ko">${q.questionKo}</div>
      </div>` : "";
    }

    const box = $("#exAnswerBox");
    if (box) {
      if (settings.typing) {
        box.hidden = false;
        /* 실전 모의고사는 늘 백지에서 시작한다 (초안은 연습 모드에서만 복원, 저장된 답변은 그대로) */
        const draft = state.mode === "practice" ? LS.get(KEY.draft(q.id), "") : "";
        if ($("#exAnswer")) {
          $("#exAnswer").value = draft;
          $("#exAnswer").disabled = false;
          $("#exAnswer").setAttribute("lang", "ja");
          $("#exAnswer").rows = 3;
        }
        if ($("#exCount")) $("#exCount").textContent = draft.length + "자";
      } else box.hidden = true;
    }

    const tools = $("#exTools");
    const playBtn = `<button class="btn small" data-act="replay">🔊 질문 다시 듣기</button>`;
    if (tools) {
      if (state.mode === "practice") {
        tools.innerHTML = `${playBtn}
          <button class="btn small ghost" data-act="skip-prep">준비 건너뛰기</button>
          <button class="btn small ghost" data-act="pause">일시정지</button>
          <button class="btn small ghost" data-act="next">다음 문항 →</button>`;
      } else {
        tools.innerHTML = `<span class="sub" style="font-size:11px;align-self:center">실전 모의고사에서는 화면에 보이는 것만으로 진행합니다.</span>`;
      }
      tools.hidden = false;
    }

    if ($("#exPanels")) $("#exPanels").innerHTML = state.mode === "practice" ? panelsHtml(q, true) : "";
    if (state.mode === "practice") bindPromoPanels($("#exPanels"));
    if ($("#exFeedback")) $("#exFeedback").innerHTML = "";

    saveSession();

    const firstOfPart = q.id === partQuestions(q.part)[0].id;
    const introHtml = `<div class="notice" id="exIntro">
        <h3>제${p.n}부 ${p.ko} · ${p.ja}</h3>
        <p>${p.tip}</p>
        <p class="jp-line">${p.ja} — 파트 안내 음성이 재생됩니다.</p>
        <div class="toolbar" style="margin:8px 0 0"><button class="btn small ghost" data-act="skip-intro">건너뛰기</button></div>
      </div>`;
    if (firstOfPart && playIntro && settings.sound) {
      if ($("#exIntroBox")) $("#exIntroBox").innerHTML = introHtml;
      const after = () => { if (state.token !== token || state.phase !== "intro") return; removeIntro(); listenPhase(); };
      playSpeech(p.bg, after, after);
      setTimeout(after, 12000);
    } else {
      if (firstOfPart) { if ($("#exIntroBox")) $("#exIntroBox").innerHTML = introHtml; setTimeout(removeIntro, 1400); }
      listenPhase();
    }
  }
  function removeIntro() { const el = $("#exIntroBox"); if (el) el.innerHTML = ""; }

  function listenPhase() {
    const q = currentQ();
    const token = state.token || 0;
    state.phase = "listen";
    clearClock();
    if ($("#exStage")) $("#exStage").className = "stage listen";
    if ($("#exStageText")) $("#exStageText").textContent = "질문 듣기";
    if ($("#exRec")) $("#exRec").classList.remove("on");
    paintClock(null);
    let moved = false;
    const startPrep = () => {
      if (moved) return;
      if (state.token !== token) return;
      moved = true;
      if (state.phase === "listen") prepPhase();
    };
    setTimeout(startPrep, 18000);
    playQuestion(q, startPrep, () => {
      if ($("#exQText")) {
        $("#exQText").innerHTML = `<div class="qtext show-ko" id="qTextBox">
          <div class="tag">음성 대신 텍스트로 표시</div>
          <div class="ja">${esc(q.questionJa)}</div>
          <div class="ko">${esc(q.questionKo)}</div>
        </div>`;
      }
      toast(q.audio ? "질문 음성을 재생하지 못했어요. 질문을 화면에 표시합니다." : "이 기기에서는 일본어 음성이 없어 질문을 화면에 표시합니다.");
      if ($("#exStageText")) $("#exStageText").textContent = "질문 읽기 (텍스트 대체)";
      const wait = Math.min(9000, 2200 + q.questionJa.length * 120);
      setTimeout(startPrep, wait);
    });
  }

  function prepPhase() {
    const q = currentQ();
    if (state.phase !== "listen" && state.phase !== "intro") return;
    stopSpeech();
    if (q.prepSec > 0) {
      state.phase = "prep";
      if ($("#exStage")) $("#exStage").className = "stage prep";
      if ($("#exStageText")) $("#exStageText").textContent = "생각할 시간";
      fx("start");
      startClock(q.prepSec, () => { fx("end"); answerPhase(); });
    } else {
      fx("start");
      answerPhase();
    }
  }

  function answerPhase() {
    const q = currentQ();
    state.phase = "answer";
    state.manualEdit = false;
    if ($("#exStage")) $("#exStage").className = "stage answer";
    if ($("#exStageText")) $("#exStageText").textContent = "답변 중";
    if ($("#exRec")) $("#exRec").classList.add("on");
    if ($("#exProgress")) {
      $("#exProgress").className = "answer";
      $("#exProgress").style.width = (state.idx / state.list.length) * 100 + "%";
    }
    if (settings.typing && $("#exAnswer")) {
      $("#exAnswer").disabled = false;
      $("#exAnswer").rows = state.mode === "exam" ? 3 : 4;
    }
    showRecPanel();
    showRecHint("");
    /* 신호음이 답변 녹음 첫머리에 찍히지 않도록 0.3초 뒤에 녹음·자막을 연다 */
    const token = state.token;
    const beginCapture = () => {
      if (state.token !== token || state.phase !== "answer") return;
      startAnswerRecording(q);
      startSubtitles(q);
    };
    if (settings.sound) setTimeout(beginCapture, 300); else beginCapture();
    startClock(q.speakSec, () => {
      fx("end");
      finishQuestion();
    });
  }

  function finishQuestion() {
    const q = currentQ();
    state.phase = "transition";
    clearClock();
    stopSpeech();
    stopSubtitles();
    stopAnswerRecording();
    if ($("#exRec")) $("#exRec").classList.remove("on");
    if ($("#exStage")) $("#exStage").className = "stage done";
    if ($("#exStageText")) $("#exStageText").textContent = "답변 종료";
    if ($("#exAnswer")) $("#exAnswer").disabled = true;
    setTimeout(() => {
      if (settings.typing) {
        saveDraft(q);
        if (state.mode === "practice" && $("#exAnswer")) $("#exAnswer").disabled = false;
      }
      LS.set(KEY.done(q.id), "1");
      if (state.mode === "practice") {
        if ($("#exPanels")) $("#exPanels").innerHTML = panelsHtml(q, false);
        bindPromoPanels($("#exPanels"));
        if ($("#exFeedback")) $("#exFeedback").innerHTML = feedbackHtml(q);
        if ($("#exStageText")) $("#exStageText").textContent = "답변 완료 — 아래에서 복습하세요";
        if ($("#exProgress")) $("#exProgress").className = "";
        if ($("#exTools")) $("#exTools").innerHTML = `<button class="btn small" data-act="replay">🔊 다시 듣기</button>
          <button class="btn small ghost" data-act="retry">다시 답하기</button>
          <button class="btn small primary" data-act="next">다음 문항 →</button>`;
        const st = $("#exStage");
        if (st && st.scrollIntoView) st.scrollIntoView({ block: "start", behavior: "smooth" });
        return;
      }
      if (state.idx + 1 >= state.list.length) { endExam(); return; }
      state.idx += 1;
      saveSession();
      buildQuestion(true);
    }, state.mode === "exam" ? 1100 : 500);
  }

  function saveDraft(q) {
    const t = $("#exAnswer");
    if (!t) return;
    const v = t.value;
    LS.set(KEY.draft(q.id), v);
    LS.set(KEY.last, JSON.stringify({
      id: q.id, part: q.part, questionJa: q.questionJa, questionKo: q.questionKo,
      userAnswer: v, updatedAt: new Date().toISOString()
    }));
  }

  function endExam() {
    clearClock();
    stopSpeech();
    stopSubtitles();
    stopAnswerRecording();
    LS.del(KEY.session);
    if (settings.sound) playSpeech("audio/end.mp3", null, null);
    renderResult();
    show("result");
    releaseWakeLock();
    setTimeout(ulockRelease, 2500);
  }

  /* ── 결과 리포트 ── */
  function scoreRowHtml() {
    const good = state.list.filter((id) => LS.get(KEY.rate(id)) === "good").length;
    const mid = state.list.filter((id) => LS.get(KEY.rate(id)) === "mid").length;
    const bad = state.list.filter((id) => LS.get(KEY.rate(id)) === "bad").length;
    const unrated = Math.max(0, state.list.length - good - mid - bad);
    const recs = state.list.filter((id) => recsFor(id).length).length;
    return `<div class="score-row${unrated ? " five" : ""}">
          <div class="cell"><b>${good}</b><span>잘 말함</span></div>
          <div class="cell"><b>${mid}</b><span>버벅임</span></div>
          <div class="cell"><b>${bad}</b><span>못 말함</span></div>
          ${unrated ? `<div class="cell"><b>${unrated}</b><span>미평가</span></div>` : ""}
          <div class="cell"><b>${recs}</b><span>녹음 저장</span></div>
        </div>
        ${unrated ? `<div class="sub" style="margin:-8px 0 12px">아직 평가하지 않은 문항 <b>${unrated}</b>개 · 아래 문항별 카드에서 <b>잘 말함 / 버벅임 / 못 말함</b>으로 남겨 보세요.</div>` : ""}`;
  }
  function updateScoreRow() {
    const box = $("#resultStats");
    if (box) box.innerHTML = scoreRowHtml();
  }

  /* B-1. 결과 리포트 최상단 박스 */
  function promoResultHtml() {
    return `<aside class="promo-result" aria-label="왕초보 SJPT 가이드 PDF 안내">
        <div><span class="promo-result-pill">1월 23일 시험까지 딱 4주</span></div>
        <p class="promo-result-lead">오늘 막힌 파트 그대로 시험장에 가시겠습니까? 준비 없이 한 번 더 응시하면 <b>84,000원</b>이 날아갑니다.</p>
        <p class="promo-result-body">무료 웹에는 없는 <b>전 예문 한글 독음</b> + <b>시간 벌기 표현 60</b> + <b>실수 12 교정표</b> + <b>4주 체크리스트</b>를 A4 30쪽 PDF 한 권으로 끝내세요.</p>
        <a class="promo-cta" href="${PROMO.url("result_box")}" target="_blank" rel="noopener">왕초보 SJPT 가이드 PDF 바로 받기 · 9,900원 →</a>
        <div class="promo-note">※ YBM 비공식 자체 제작 학습 자료</div>
      </aside>`;
  }

  function renderResult() {
    const answered = state.list.filter((id) => (LS.get(KEY.draft(id), "") || "").trim().length > 0).length;
    const recs = state.list.filter((id) => recsFor(id).length).length;
    const spoken = state.list.reduce((a, id) => a + recsFor(id).reduce((b, m) => b + (Number(m.dur) || 0), 0), 0);
    if ($("#resultHead")) {
      /* B-1 박스는 점수 헤더 바로 아래 — 완료·점수를 먼저 보고, 이탈 직전에 제안한다 */
      $("#resultHead").innerHTML = `
        <div class="report-head">
          <div class="cap">실전 모의고사 완료 · ${state.list.length}문항</div>
          <div class="big">${answered}<span style="font-size:18px;opacity:.5">/${state.list.length}</span></div>
          <div class="cap">답변을 기록한 문항</div>
        </div>
        ${promoResultHtml()}
        <div id="resultStats">${scoreRowHtml()}</div>
        <div class="sub" style="margin:-4px 0 12px">${recs ? `🎧 ${recs}문항의 내 목소리를 녹음했습니다 · 총 발화 ${fmtDur(spoken)}. 아래 문항별 <b>▶ 내 답변 듣기</b>로 바로 들어 보세요.` : "이번 회차는 저장된 녹음이 없습니다. 마이크 권한을 허용하면 다음 시험부터 문항별로 다시 들을 수 있어요."}
        ${state.list.some((id) => !byId[id].audio) ? " 이번 회차에는 기기 내장 음성(또는 텍스트 대체)으로 출제된 문항이 포함되어 있습니다." : ""}</div>
        <div class="notice"><h3>복습은 지금부터</h3><p>실제 시험에서는 답변 직후 해설이 나오지 않습니다. 모의고사가 끝난 지금, 내 목소리 녹음 → 내 답변 기록 → 모범 답안 순서로 비교해 보세요.</p></div>
        <div class="toolbar" style="margin-bottom:6px">
          <button class="btn small ghost" data-act="clear-session-recs">이번 회차 녹음 지우기</button>
          <button class="btn small ghost" data-act="clear-recs">녹음 모두 지우기</button>
        </div>`;
    }
    if ($("#resultBody")) {
      $("#resultBody").innerHTML = state.list.map((id, i) => reviewCardHtml(byId[id], i)).join("");
    }
  }

  function recBlockHtml(q) {
    const list = recsFor(q.id);
    if (!list.length) {
      return `<div class="rec-play none"><span>🎧 이 문항은 녹음이 없습니다${settings.record ? "" : " (설정에서 녹음 꺼짐)"}</span></div>`;
    }
    const total = list.reduce((a, m) => a + (Number(m.dur) || 0), 0);
    return `<div class="rec-play">
      ${list.map((m, i) => `<button class="btn small primary" data-act="play-rec" data-key="${m.key}" data-qid="${q.id}">▶ ${list.length > 1 ? "녹음 " + (i + 1) : "내 답변 듣기"}</button>
        <span class="mono dur">${fmtDur(m.dur)}</span>`).join("")}
      <button class="btn small ghost" data-act="save-rec" data-key="${list[list.length - 1].key}" data-qid="${q.id}">저장·공유</button>
      ${list.length > 1 ? `<span class="sub" style="font-size:10.5px;flex:1 1 100%">화면 전환 등으로 녹음이 나뉘었습니다 · 합계 ${fmtDur(total)}</span>` : ""}
      <div class="audio-slot"></div>
    </div>`;
  }

  function transcriptLine(q) {
    const tr = LS.get(KEY.transcript(q.id), "");
    if (!tr) return "";
    return `<div class="transcript"><span class="lab">음성인식 자막</span>${esc(tr)}</div>`;
  }

  function fbButtons(q) {
    return `<div class="toolbar" style="margin-top:4px">
      <button class="btn small primary" data-act="copy-fb" data-qid="${q.id}">📋 내 답변·문항 복사 (피드백 요청)</button>
      <button class="btn small ghost" data-act="share-fb" data-qid="${q.id}">📤 공유</button>
      <button class="btn small ghost" data-act="bookmark" data-qid="${q.id}">${LS.get(KEY.bookmark(q.id)) ? "★ 북마크됨" : "☆ 북마크"}</button>
    </div>`;
  }

  function reviewCardHtml(q, i) {
    const draft = LS.get(KEY.draft(q.id), "");
    const rate = LS.get(KEY.rate(q.id), "");
    const bm = LS.get(KEY.bookmark(q.id));
    return `<div class="q-review">
      <div class="top-line">
        <span class="n">${String(i + 1).padStart(2, "0")}</span>
        <span class="t">제${q.part}부 · ${q.partTitle.ko}</span>
        <span class="rate" data-qid="${q.id}">
          <button data-act="rate" data-rate="good" class="${rate === "good" ? "on" : ""}">잘 말함</button>
          <button data-act="rate" data-rate="mid" class="${rate === "mid" ? "on" : ""}">버벅임</button>
          <button data-act="rate" data-rate="bad" class="${rate === "bad" ? "on" : ""}">못 말함</button>
        </span>
      </div>
      <div class="ja">${esc(q.questionJa)}</div>
      <div class="myans">${esc(q.questionKo)}</div>
      ${recBlockHtml(q)}
      <div class="mine"><span class="lab">내 답변</span>${draft ? highlight(draft, q) : "<span style=\"opacity:.5\">기록 없음</span>"}</div>
      ${transcriptLine(q)}
      ${panelsHtml(q, false)}
      ${fbButtons(q)}
      ${LS.get(KEY.feedback(q.id)) ? `<div class="feedback"><h4>피드백 메모</h4><p>${esc(LS.get(KEY.feedback(q.id)))}</p></div>` : ""}
    </div>`;
  }

  /* ── 공용 HTML 조각 ── */
  function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

  function highlight(text, q) {
    let out = esc(text);
    (q.vocab || []).forEach((v) => {
      const w = v.word.replace(/〜/g, "");
      if (!w || w.length < 2) return;
      out = out.split(w).join(`<mark>${w}</mark>`);
    });
    return out;
  }

  /* B-2. 제5·6·7부 모범답안 열람 직후 인라인 카드 (세션당 파트별 1회 노출)
     · 항상 hidden으로 두고, 모범답안 토글이 열릴 때 bindPromoPanels가 한 번만 노출한다. */
  function promoCardHtml(q) {
    return `<aside class="promo-card" data-promo-card hidden aria-label="한글 독음 PDF 안내">
          <span class="promo-card-tag">왕초보 SJPT 가이드 · 9,900원</span>
          <p>한자·히라가나 뼈대만 보고 바로 입이 안 떨어진다면? PDF 가이드에는 모든 일본어 예문에 한글 독음이 달려 있어 히라가나를 못 읽어도 바로 소리 내어 외울 수 있습니다. 시험장에서 머릿속이 하얘질 때 쓰는 시간 벌기 표현 60선까지 함께 확인하세요.</p>
          <a class="promo-card-link" href="${PROMO.url("answer_card")}" target="_blank" rel="noopener">한글 독음 페이지 미리보기 →</a>
          <div class="promo-note">※ YBM 비공식 자체 제작 학습 자료</div>
        </aside>`;
  }

  function bindPromoPanels(root) {
    if (!root) return;
    $$("details.promo-panel", root).forEach((d) => {
      if (d.dataset.promoBound) return;
      d.dataset.promoBound = "1";
      d.addEventListener("toggle", () => {
        if (!d.open) return;
        const card = d.querySelector("[data-promo-card]");
        if (!card || !card.hidden) return;
        const part = +d.dataset.promoPart;
        let seen = [];
        try { seen = JSON.parse(SS.get(PROMO.cardSeenKey, "[]")); } catch (e) { seen = []; }
        if (!Array.isArray(seen)) seen = [];
        if (seen.indexOf(part) >= 0) return;
        seen.push(part);
        SS.set(PROMO.cardSeenKey, JSON.stringify(seen));
        card.hidden = false;
      });
    });
  }

  function panelsHtml(q, inPractice) {
    const chunkTicks = (() => { try { return JSON.parse(LS.get(KEY.chunks(q.id), "[]")); } catch (e) { return []; } })();
    const promoable = state.mode === "practice" && q.part >= 5 && q.part <= 7;
    return `
      <details class="panel${promoable ? " promo-panel" : ""}"${promoable ? ` data-promo-part="${q.part}"` : ""}>
        <summary>📝 모범 답안 · 해석</summary>
        <div class="body model">
          <div class="ja">${esc(q.modelAnswerJa)}</div>
          <div class="ko">${esc(q.modelAnswerKo)}</div>
          ${promoable ? promoCardHtml(q) : ""}
        </div>
      </details>
      <details class="panel">
        <summary>🧩 문장 쪼개기 (따라 말하며 체크)</summary>
        <div class="body">
          <ul class="chunk-list">
            ${q.chunks.map((c, i) => `
              <li class="chunk tick ${chunkTicks.indexOf(i) >= 0 ? "on" : ""}" data-act="chunk" data-qid="${q.id}" data-i="${i}">
                <span class="box">✓</span>
                <span class="txts"><b>${esc(c.ja)}</b><span>${esc(c.ko)}</span></span>
              </li>`).join("")}
          </ul>
          <div class="sub" style="margin-top:8px">덩어리마다 세 번씩 소리 내어 읽고 체크하세요. 쪼갠 문장이 입에 붙으면 실제 답변이 길어집니다.</div>
        </div>
      </details>
      <details class="panel">
        <summary>🔤 핵심 단어 · 표현</summary>
        <div class="body">
          <div class="vocab-list">
            ${q.vocab.map((v) => `<span class="vocab"><b>${esc(v.word)}</b><span>${esc(v.reading)} · ${esc(v.meaning)}</span></span>`).join("")}
          </div>
        </div>
      </details>`;
  }

  function feedbackHtml(q) {
    const fb = LS.get(KEY.feedback(q.id), "");
    return `
      ${recBlockHtml(q)}
      ${transcriptLine(q)}
      ${fbButtons(q)}
      ${fb ? `<div class="feedback"><h4>피드백 메모</h4><p>${esc(fb)}</p></div>` : ""}`;
  }

  /* ── 복사·공유 피드백 ── */
  function feedbackPayload(q) {
    const draft = LS.get(KEY.draft(q.id), "");
    const tr = LS.get(KEY.transcript(q.id), "");
    const recList = recsFor(q.id);
    const spoken = recList.reduce((a, m) => a + (Number(m.dur) || 0), 0);
    const lines = [
      "[SJPT 답변 피드백 요청]",
      `문항: 제${q.part}부 ${q.partTitle.ko} (${q.id})`,
      `질문: ${q.questionJa}`,
      `질문 뜻: ${q.questionKo}`,
      `준비 ${q.prepSec}초 / 답변 ${q.speakSec}초 · 실제 발화 ${recList.length ? fmtDur(spoken) : "녹음 없음"}`,
      "",
      `내 답변: ${draft || "(기록 없음)"}`,
      tr ? `음성인식 자막: ${tr}` : "",
      "",
      "이 답변을 SJPT 실제 채점 기준(발음·유창성·문법·내용 충실도)으로 평가해 주세요.",
      "1) 예상 등급과 이유 2) 문법·표현 오류 교정 3) 더 자연스러운 모범 답안(일본어+한국어)",
      "4) 같은 문항에서 점수를 올릴 구체적인 팁 3가지 순서로 정리해 주세요."
    ];
    return lines.filter((l) => l !== "").join("\n");
  }

  async function copyText(text, areaSel) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) {}
    try {
      const ta = (areaSel && $(areaSel)) || $("#fbText");
      if (ta) {
        ta.focus();
        ta.select();
        if (ta.setSelectionRange) ta.setSelectionRange(0, ta.value.length);
      }
      if (document.execCommand && document.execCommand("copy")) return true;
    } catch (e) {}
    return false;
  }

  function openFeedbackSheet(q) {
    const text = feedbackPayload(q);
    openSheet(`<h5>📋 피드백 받기</h5>
      <p>아래 내용을 복사해 롱이·제미나이 채팅에 붙여넣으면 채점과 첨삭을 받을 수 있어요. 복사가 안 되면 칸을 길게 눌러 직접 선택해 복사하세요.</p>
      <textarea id="fbText" rows="9" readonly>${esc(text)}</textarea>
      <div class="row">
        <button class="btn ghost" data-act="copy-fb-text">복사</button>
        <button class="btn primary" data-act="share-fb-text">공유</button>
      </div>
      <div class="row" style="margin-top:8px"><button class="btn ghost" data-close="1">닫기</button></div>`);
  }

  /* ── 연습 노트 ── */
  function renderNotes() {
    const rated = {};
    QUESTIONS.forEach((q) => {
      const r = LS.get(KEY.rate(q.id));
      if (!r) return;
      rated[q.part] = rated[q.part] || { good: 0, mid: 0, bad: 0 };
      rated[q.part][r] += 1;
    });
    const weak = Object.keys(rated)
      .map((p) => ({ part: +p, ...rated[p] }))
      .filter((x) => x.bad + x.mid > 0)
      .sort((a, b) => (b.bad * 2 + b.mid) - (a.bad * 2 + a.mid));

    if ($("#notesWeak")) {
      $("#notesWeak").innerHTML = weak.length ? `<div class="card">
        <h2>약한 파트</h2>
        <div class="sub">시험 후 자가 평가를 모은 결과입니다.</div>
        <div class="weak-list" style="margin-top:10px">
          ${weak.map((w) => {
            const total = w.good + w.mid + w.bad;
            const score = total ? ((w.good * 2 + w.mid) / (total * 2)) * 100 : 0;
            return `<div class="weak"><span>제${w.part}부 ${PARTS[w.part - 1].ko}</span>
              <span class="bar"><i style="width:${100 - Math.round(score)}%"></i></span>
              <span class="n">${w.bad + w.mid}문항</span></div>`;
          }).join("")}
        </div></div>` : "";
    }

    const items = QUESTIONS.filter((q) =>
      LS.get(KEY.bookmark(q.id)) || LS.get(KEY.draft(q.id)) || LS.get(KEY.feedback(q.id)) || LS.get(KEY.transcript(q.id))
    );
    if ($("#notesBody")) {
      $("#notesBody").innerHTML = items.length ? items.map((q) => {
        const draft = LS.get(KEY.draft(q.id), "");
        const fb = LS.get(KEY.feedback(q.id), "");
        const bm = LS.get(KEY.bookmark(q.id));
        return `<div class="note-item">
          <div class="row1">
            <span class="badge">${q.part}부</span>
            <span class="q">${esc(q.questionJa)}</span>
          </div>
          ${draft ? `<div class="ans">${highlight(draft, q)}</div>` : ""}
          ${transcriptLine(q)}
          ${fb ? `<div class="feedback" style="margin-top:8px"><h4>피드백 메모</h4><p>${esc(fb)}</p></div>` : ""}
          <div class="toolbar" style="margin:8px 0 0">
            <button class="btn small ghost" data-act="open-q" data-qid="${q.id}">문항 열기</button>
            <button class="btn small ghost" data-act="copy-fb" data-qid="${q.id}">📋 복사</button>
            <button class="btn small ghost" data-act="bookmark" data-qid="${q.id}">${bm ? "★ 북마크 해제" : "☆ 북마크"}</button>
          </div>
        </div>`;
      }).join("") : `<div class="empty"><span class="ico">🗂</span>아직 기록이 없습니다.<br>파트별 연습에서 답변을 적고 북마크하면 여기에 모입니다.</div>`;
    }

    if ($("#notesExport")) {
      $("#notesExport").innerHTML = `
        <details class="panel">
          <summary>📦 기록 백업 · 복원</summary>
          <div class="body">
            <div class="sub" style="margin-bottom:8px">[내 기록 채우기]를 누르면 아래 칸에 기록이 들어갑니다. 칸을 길게 눌러 전체 선택 → 복사해 두면 기기를 바꿔도 옮길 수 있어요. (녹음 파일은 백업에 포함되지 않습니다)</div>
            <textarea id="backupArea" rows="5" placeholder="여기에 백업 기록을 붙여넣고 [불러오기]를 누르세요"></textarea>
            <div class="toolbar" style="margin-top:8px">
              <button class="btn small" data-act="fill-backup">내 기록 채우기</button>
              <button class="btn small ghost" data-act="import-backup">붙여넣은 기록 불러오기</button>
            </div>
          </div>
        </details>
        <details class="panel">
          <summary>🎧 녹음 안내</summary>
          <div class="body">
            <div class="sub">답변 녹음은 이 기기(브라우저 저장소)에만 저장되고 어디에도 전송되지 않습니다. 최근 60개까지 보관하며, 새 시험을 시작할 때 자동 정리하도록 설정할 수 있어요. 저장 공간을 비우려면 아래 버튼을 누르세요.</div>
            <div class="toolbar" style="margin-top:8px"><button class="btn small ghost" data-act="clear-recs">녹음 모두 지우기</button></div>
          </div>
        </details>`;
    }
  }

  function exportData() {
    const out = {};
    QUESTIONS.forEach((q) => {
      ["draft", "bookmark", "rate", "feedback", "done", "transcript"].forEach((k) => {
        const v = LS.get(KEY[k](q.id), "");
        if (v !== "") out[k + ":" + q.id] = v;
      });
    });
    return JSON.stringify(out);
  }

  /* ── 마이크 테스트 ── */
  const MIC = { rec: null, chunks: [], blob: null, url: "", timer: null, raf: 0, startedAt: 0, canvas: null };

  async function micTest() {
    const res = $("#micResult");
    if (!REC.supported) { if (res) res.textContent = "이 브라우저에서는 녹음이 지원되지 않아요."; return; }
    if (MIC.rec) return;
    unlockAudio();
    let stream;
    try {
      stream = await ensureMic();
    } catch (e) {
      REC.state = (e && e.name === "NotAllowedError") ? "denied" : "idle";
      if (res) res.textContent = micErrorMessage(e);
      toast("마이크를 열지 못했습니다.");
      return;
    }
    const mime = recMime();
    let r;
    try { r = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream); }
    catch (e) { if (res) res.textContent = "녹음기를 시작하지 못했어요."; return; }
    MIC.rec = r;
    MIC.chunks = [];
    MIC.startedAt = now();
    MIC.canvas = $("#micMeter");
    startMeter(MIC.canvas);
    if (res) res.textContent = "🎙 녹음 중… 3초 동안 일본어로 말해 보세요.";
    r.ondataavailable = (ev) => { const d = ev.data; if (d && (d.size || d.byteLength)) MIC.chunks.push(d); };
    r.onstop = () => {
      stopMeter();
      MIC.rec = null;
      clearInterval(MIC.timer);
      const dur = (now() - MIC.startedAt) / 1000;
      const type = (MIC.chunks[0] && MIC.chunks[0].type) || "audio/webm";
      const blob = new Blob(MIC.chunks, { type });
      MIC.blob = blob;
      if (MIC.url) { try { URL.revokeObjectURL(MIC.url); } catch (e) {} }
      MIC.url = URL.createObjectURL(blob);
      const btn = $('[data-act="mic-play"]');
      if (btn) btn.disabled = false;
      if (res) res.textContent = `✅ ${dur.toFixed(1)}초 녹음 완료 (${fmtSize(blob.size)}) — ‘▶ 내 목소리 듣기’로 바로 확인하세요.`;
      if (micLevel() < 0.02) { /* 무음 경고는 아래에서 */ }
      const silence = blob.size < 4000;
      if (silence && res) res.textContent += " 소리가 작았다면 마이크 위치를 확인해 보세요.";
    };
    try { r.start(300); } catch (e) { MIC.rec = null; return; }
    MIC.timer = setInterval(() => {
      const t = (now() - MIC.startedAt) / 1000;
      if (res) res.textContent = `🎙 녹음 중… ${Math.max(0, 3 - t).toFixed(1)}초`;
      if (t >= 3) { try { if (r.state === "recording") r.stop(); } catch (e) {} }
    }, 100);
    setTimeout(() => { try { if (MIC.rec && MIC.rec.state === "recording") MIC.rec.stop(); } catch (e) {} }, 3300);
  }

  function micPlay() {
    if (!MIC.blob) return;
    if (!MIC.url) MIC.url = URL.createObjectURL(MIC.blob);
    try {
      const a = new Audio(MIC.url);
      a.play().catch(() => {});
      toast("내 목소리를 재생합니다.");
    } catch (e) {}
  }

  /* ── 화면 잠금 방지 ── */
  let wakeLock = null;
  async function requestWakeLock() {
    try {
      if (!("wakeLock" in navigator) || wakeLock) return;
      wakeLock = await navigator.wakeLock.request("screen");
      wakeLock.addEventListener("release", () => { wakeLock = null; });
    } catch (e) { wakeLock = null; }
  }
  function releaseWakeLock() {
    try { if (wakeLock) { wakeLock.release(); wakeLock = null; } } catch (e) {}
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    requestWakeLock();
    if (state.timer) clockTick();
    /* 백그라운드에서 OS가 마이크를 끊었으면 복귀 시 새로 녹음한다 */
    if (state.phase === "answer" && settings.record) {
      const st = REC.recorder && REC.recorder.state;
      const remain = state.endAt ? state.endAt - Date.now() : 0;
      if ((!REC.recorder || st === "inactive" || st === "paused") && remain > 2000) {
        REC.state = "idle";
        startAnswerRecording(currentQ(), true);
      } else if ((!REC.recorder || st === "inactive") && remain <= 2000) {
        showRecHint("화면 전환으로 녹음이 끊겼어요. 이 문항의 남은 답변은 녹음되지 않습니다.");
      }
    }
    if (state.phase === "answer" && settings.subtitle && !SUB.rec && !SUB.blocked) startSubtitles(currentQ());
  });

  /* ── 이벤트 ── */
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-act],[data-toggle]");
    if (t && t.dataset.toggle) {
      const k = t.dataset.toggle;
      settings[k] = !settings[k];
      saveSettings();
      t.setAttribute("aria-checked", String(settings[k]));
      if (k === "record" && !settings.record) stopAnswerRecording(true);
      if (k === "subtitle" && !settings.subtitle) stopSubtitles();
      renderHome();
      return;
    }
    if (!t) return;
    const act = t.dataset.act;

    if (act === "tab") {
      unlockAudio();
      show(t.dataset.tab);
      if (t.dataset.tab === "home") renderHome();
      if (t.dataset.tab === "parts") renderParts();
      if (t.dataset.tab === "notes") renderNotes();
      return;
    }
    if (act === "bank-all") { renderBank(0); show("bank"); return; }
    if (act === "bank-filter") { renderBank(+t.dataset.part); return; }

    if (act === "install") { doInstall(); return; }
    if (act === "install-guide") { showInstallGuide(); return; }
    if (act === "promo-strip-close") {
      SS.set(PROMO.stripClosedKey, "1");
      const strip = $("#promoStrip");
      if (strip) strip.hidden = true;
      return;
    }

    if (act === "new-exam") { startExam(false); return; }
    if (act === "resume") {
      const sess = readSession();
      if (!sess) return;
      state.sessionId = sess.sessionId || newSessionId();
      if (sess.mode === "practice") {
        state.mode = "practice"; state.list = sess.list; state.idx = sess.idx;
        show("exam"); buildQuestion(false);
      } else startExam(true);
      return;
    }
    if (act === "discard") { LS.del(KEY.session); renderHome(); return; }
    if (act === "part" || act === "part-seq") {
      const n = +t.dataset.part;
      state.mode = "practice";
      state.sessionId = newSessionId();
      const pool = partQuestions(n).map((q) => q.id);
      state.list = act === "part" ? shuffle(pool) : pool;
      state.idx = 0;
      unlockAudio();
      show("exam");
      buildQuestion(true);
      return;
    }
    if (act === "part-list") { renderBank(+t.dataset.part); show("bank"); return; }
    if (act === "orient-play") { unlockAudio(); playSpeech("audio/orient.mp3", null, () => toast("음을 재생하지 못했어요.")); return; }
    if (act === "orient-full") { unlockAudio(); playSpeech("audio/orient.mp3", null, () => toast("음을 재생하지 못했어요.")); return; }
    if (act === "mic-record") { micTest(); return; }
    if (act === "mic-play") { micPlay(); return; }
    if (act === "mic-permission") {
      unlockAudio();
      REC.denied = false;
      ensureMic().then(() => {
        REC.state = "idle";
        if ($("#screen-orient").classList.contains("active")) renderOrient(false);
        toast("마이크를 사용할 수 있어요.");
        if (state.phase === "answer") startAnswerRecording(currentQ());
      }).catch((err) => {
        REC.state = (err && err.name === "NotAllowedError") ? "denied" : "idle";
        if (err && err.name === "NotAllowedError") REC.denied = true;
        if ($("#screen-orient").classList.contains("active")) renderOrient(false);
        toast(micErrorMessage(err));
      });
      return;
    }
    if (act === "mic-check") {
      state.mode = "exam";
      show("orient");
      renderOrient(false);
      return;
    }
    if (act === "sr-off") {
      settings.subtitle = false;
      saveSettings();
      stopSubtitles();
      showRecHint("음성인식 자막을 껐습니다. 녹음은 계속됩니다.");
      toast("자막을 껐습니다. 녹음은 계속됩니다.");
      return;
    }
    if (act === "exam-begin") { beginExam(); return; }
    if (act === "orient-skip") { unlockAudio(); requestWakeLock(); show("exam"); buildQuestion(false); return; }
    if (act === "skip-intro") { removeIntro(); stopSpeech(); if (state.phase === "intro") listenPhase(); return; }
    if (act === "replay") {
      const q = currentQ();
      if (state.phase === "answer") { stopSpeech(); playQuestion(q, null, null); return; }
      listenPhase();
      return;
    }
    if (act === "skip-prep") {
      if (state.phase === "prep" || state.phase === "listen") {
        clearClock(); stopSpeech();
        if (currentQ().prepSec > 0) fx("start");
        answerPhase();
      }
      return;
    }
    if (act === "pause") {
      if (state.phase !== "prep" && state.phase !== "answer") return;
      if (!state.paused) {
        state.pauseRemain = Math.max(0, state.endAt - Date.now());
        state.paused = true;
        clearClock();
        t.textContent = "계속하기";
        if ($("#exStageText")) $("#exStageText").textContent = "일시정지";
        if (state.phase === "answer") {
          stopAnswerRecording();
          stopSubtitles();
          showRecHint("일시정지 중에는 녹음이 멈춥니다. 계속하기를 누르면 새로 녹음합니다.");
        }
      } else {
        state.paused = false;
        state.endAt = Date.now() + state.pauseRemain;
        state.timer = setInterval(clockTick, 100);
        t.textContent = "일시정지";
        if ($("#exStageText")) $("#exStageText").textContent = state.phase === "answer" ? "답변 중" : "생각할 시간";
        if (state.phase === "answer") { startAnswerRecording(currentQ()); startSubtitles(currentQ()); }
      }
      return;
    }
    if (act === "next") {
      clearClock(); stopSpeech(); stopSubtitles(); stopAnswerRecording(true);
      if (state.mode === "practice") {
        if (state.idx + 1 >= state.list.length) {
          LS.del(KEY.session);
          toast("이 파트의 문항을 모두 마쳤습니다.");
          show("home"); renderHome();
          return;
        }
        state.idx += 1; saveSession(); buildQuestion(true); return;
      }
      if (state.idx + 1 >= state.list.length) endExam();
      else { state.idx += 1; saveSession(); buildQuestion(true); }
      return;
    }
    if (act === "retry") {
      stopSubtitles(); stopAnswerRecording(true);
      buildQuestion(false);
      return;
    }
    if (act === "zoom") {
      const key = t.dataset.art;
      let svg = "";
      try { svg = (window.SJPT_ART && window.SJPT_ART(key)) || (window.SJPT_ART2 && window.SJPT_ART2(key)) || ""; } catch (err) {}
      if ($("#lightboxInner")) $("#lightboxInner").innerHTML = svg;
      $("#lightbox").classList.add("open");
      return;
    }
    if (act === "bookmark") {
      const id = t.dataset.qid;
      if (LS.get(KEY.bookmark(id))) { LS.del(KEY.bookmark(id)); toast("북마크를 해제했습니다."); t.textContent = "☆ 북마크"; }
      else { LS.set(KEY.bookmark(id), "1"); toast("연습 노트에 담았습니다."); t.textContent = "★ 북마크됨"; }
      return;
    }
    if (act === "rate") {
      const id = t.parentElement.dataset.qid;
      const v = t.dataset.rate;
      LS.set(KEY.rate(id), v);
      $$("button", t.parentElement).forEach((b) => b.classList.toggle("on", b === t));
      updateScoreRow();
      return;
    }
    if (act === "chunk") {
      const id = t.dataset.qid;
      const i = +t.dataset.i;
      let arr = [];
      try { arr = JSON.parse(LS.get(KEY.chunks(id), "[]")); } catch (err) {}
      if (arr.indexOf(i) >= 0) arr = arr.filter((x) => x !== i); else arr.push(i);
      LS.set(KEY.chunks(id), JSON.stringify(arr));
      t.classList.toggle("on", arr.indexOf(i) >= 0);
      return;
    }
    if (act === "open-q") {
      const id = t.dataset.qid;
      const q = byId[id];
      state.mode = "practice";
      state.sessionId = newSessionId();
      state.list = partQuestions(q.part).map((x) => x.id);
      state.idx = state.list.indexOf(id);
      show("exam");
      buildQuestion(false);
      return;
    }
    if (act === "copy-fb" || act === "share-fb") {
      const q = byId[t.dataset.qid];
      if (!q) return;
      if (act === "copy-fb") openFeedbackSheet(q);
      else {
        const text = feedbackPayload(q);
        if (navigator.share) {
          navigator.share({ title: "SJPT 답변 피드백 요청", text }).catch(() => {
            copyText(text, "#fbText").then((ok) => toast(ok ? "클립보드에 복사했어요." : "복사가 안 됐어요. 직접 선택해 복사해 주세요."));
          });
        } else {
          copyText(text, "#fbText").then((ok) => toast(ok ? "클립보드에 복사했어요." : "복사가 안 됐어요. 직접 선택해 복사해 주세요."));
        }
      }
      return;
    }
    if (act === "copy-fb-text") {
      const ta = $("#fbText");
      copyText(ta ? ta.value : "", "#fbText").then((ok) => toast(ok ? "복사했습니다. 롱이·제미나이 채팅에 붙여넣어 주세요." : "복사가 안 됐어요. 칸을 길게 눌러 직접 복사해 주세요."));
      return;
    }
    if (act === "share-fb-text") {
      const ta = $("#fbText");
      const text = ta ? ta.value : "";
      if (navigator.share) {
        navigator.share({ title: "SJPT 답변 피드백 요청", text }).catch(() => {
          copyText(text, "#fbText").then((ok) => toast(ok ? "클립보드에 복사했어요." : "복사가 안 됐어요."));
        });
      } else {
        copyText(text, "#fbText").then((ok) => toast(ok ? "클립보드에 복사했어요." : "복사가 안 됐어요."));
      }
      return;
    }
    if (act === "play-rec") {
      const key = t.dataset.key;
      const q = byId[t.dataset.qid] || null;
      const slot = t.parentElement.querySelector(".audio-slot");
      getRecording(key).then((rec) => {
        if (!rec || !rec.blob) { toast("녹음을 찾지 못했어요."); return; }
        const url = recUrl(key, rec);
        if (!slot) return;
        slot.innerHTML = "";
        const a = document.createElement("audio");
        a.controls = true;
        a.preload = "auto";
        a.src = url;
        a.className = "myrec";
        slot.appendChild(a);
        const p = a.play();
        if (p && p.catch) p.catch(() => {});
        if (q) LS.set(KEY.last, JSON.stringify({ id: q.id, userAnswer: LS.get(KEY.draft(q.id), ""), updatedAt: new Date().toISOString() }));
      });
      return;
    }
    if (act === "save-rec") {
      const key = t.dataset.key;
      const qid = t.dataset.qid;
      getRecording(key).then(async (rec) => {
        if (!rec || !rec.blob) { toast("녹음을 찾지 못했어요."); return; }
        const ext = /mp4/.test(rec.blob.type) ? "m4a" : (/ogg/.test(rec.blob.type) ? "ogg" : "webm");
        const name = `SJPT_${qid}_${new Date(rec.ts || Date.now()).toISOString().slice(0, 10)}.${ext}`;
        try {
          const file = new File([rec.blob], name, { type: rec.blob.type });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], title: name });
            return;
          }
        } catch (e) {}
        try {
          const url = URL.createObjectURL(rec.blob);
          const a = document.createElement("a");
          a.href = url; a.download = name;
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 4000);
          toast("녹음 파일을 저장했습니다. (" + name + ")");
        } catch (e) { toast("저장에 실패했어요. 길게 눌러 저장해 보세요."); }
      });
      return;
    }
    if (act === "clear-recs") {
      openSheet(`<h5>저장된 녹음을 모두 지울까요?</h5>
        <p>${REC.meta.length}개 · ${fmtSize(recTotalSize())}가 이 기기에서 삭제됩니다. 되돌릴 수 없습니다. (답변 기록·북마크는 그대로 남습니다)</p>
        <div class="row"><button class="btn ghost" data-close="1">취소</button><button class="btn danger" data-act="clear-recs-yes">모두 지우기</button></div>`);
      return;
    }
    if (act === "clear-recs-yes") { closeSheet(); clearRecordings(); return; }
    if (act === "clear-session-recs") {
      const bases = state.list.map((id) => sessionKey(id));
      const inSession = REC.meta.filter((m) => bases.some((b) => m.key === b || m.key.indexOf(b + "~") === 0));
      inSession.forEach((m) => {
        REC.mem.delete(m.key);
        const u = REC.urls.get(m.key);
        if (u) { try { URL.revokeObjectURL(u); } catch (e) {} REC.urls.delete(m.key); }
        dbDelete(m.key);
      });
      const drop = new Set(inSession.map((m) => m.key));
      REC.meta = REC.meta.filter((m) => !drop.has(m.key));
      renderRecStore(); renderResult(); toast("이번 회차 녹음을 지웠습니다.");
      return;
    }
    if (act === "quit") {
      openSheet(`<h5>시험을 중단할까요?</h5>
        <p>지금까지 적은 답변과 녹음은 저장됩니다. 이어서 하려면 홈의 '이어서 하기'를 눌러 주세요.<br><b>'계속 응시'를 눌러도 답변 시간은 그동안 그대로 흘러갑니다.</b></p>
        <div class="row"><button class="btn ghost" data-close="1">계속 응시</button><button class="btn danger" data-act="quit-confirm">중단하기</button></div>`);
      return;
    }
    if (act === "quit-confirm") {
      closeSheet();
      clearClock(); stopSpeech(); stopSubtitles(); stopAnswerRecording(true);
      LS.del(KEY.session);
      show("home"); renderHome();
      releaseWakeLock();
      setTimeout(ulockRelease, 1500);
      return;
    }
    if (act === "result-home") { show("home"); renderHome(); return; }
    if (act === "result-parts") { show("parts"); renderParts(); return; }
    if (act === "fill-backup") {
      const ta = $("#backupArea");
      if (!ta) return;
      ta.value = exportData();
      ta.focus();
      toast("기록을 채웠습니다. 길게 눌러 복사해 두세요.");
      return;
    }
    if (act === "import-backup") {
      const v = ($("#backupArea") && $("#backupArea").value) || "";
      let data = null;
      try { data = JSON.parse(v); } catch (err) { toast("기록 형식이 올바르지 않습니다."); return; }
      let n = 0;
      Object.keys(data || {}).forEach((k) => {
        const [kind, id] = k.split(":");
        if (!byId[id]) return;
        const map = { draft: KEY.draft, bookmark: KEY.bookmark, rate: KEY.rate, feedback: KEY.feedback, done: KEY.done, transcript: KEY.transcript };
        const fn = map[kind];
        if (!fn) return;
        LS.set(fn(id), String(data[k]));
        n += 1;
      });
      toast(n + "개 기록을 불러왔습니다.");
      renderNotes();
      return;
    }
    if (act === "update-reload") { applyUpdate(); return; }
  });

  $("#lightbox").addEventListener("click", () => $("#lightbox").classList.remove("open"));

  document.addEventListener("input", (e) => {
    if (e.target.id === "exAnswer") {
      const q = currentQ();
      if (!q) return;
      state.manualEdit = true;
      LS.set(KEY.draft(q.id), e.target.value);
      LS.set(KEY.last, JSON.stringify({
        id: q.id, part: q.part, questionJa: q.questionJa, questionKo: q.questionKo,
        userAnswer: e.target.value, updatedAt: new Date().toISOString()
      }));
      if ($("#exCount")) $("#exCount").textContent = e.target.value.length + "자";
    }
  });

  /* ── 페이지 이탈: 마이크 정리 ── */
  window.addEventListener("pagehide", () => { stopSubtitles(); stopAnswerRecording(true); ulockRelease(); });


  /* ── PWA: SW 등록 · 설치 · 업데이트 ── */
  let swReg = null;
  function showUpdateBar() {
    const exam = $("#screen-exam");
    if (exam && exam.classList.contains("active") && state.phase !== "idle") {
      window.__updatePending = true;
      return;
    }
    const bar = $("#updateBar");
    if (bar) bar.hidden = false;
  }
  function applyUpdate() {
    if (swReg && swReg.waiting) {
      swReg.waiting.postMessage({ type: "SKIP_WAITING" });
    } else {
      location.reload();
    }
  }
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").then((reg) => {
        swReg = reg;
        if (reg.waiting && navigator.serviceWorker.controller) showUpdateBar();
        reg.addEventListener("updatefound", () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener("statechange", () => {
            if (nw.state === "installed" && navigator.serviceWorker.controller) showUpdateBar();
          });
        });
      }).catch(() => {});
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        /* 새 워커가 활성화되면 한 번만 새로고침 */
        if (!window.__sjptReloaded) { window.__sjptReloaded = true; location.reload(); }
      });
    });
  }
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    renderInstallCard();
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    LS.set(KEY.installed, "1");
    renderInstallCard();
    toast("홈 화면에 설치했어요! 이제 아이콘으로 바로 시작할 수 있습니다.");
  });
  const bar = $("#updateBar");
  if (bar) bar.addEventListener("click", applyUpdate);

  /* ── 시작 ── */
  function init() {
    renderHome();
    renderParts();
    renderNotes();
    renderBankFilter(0);
    show("home");
    if (SS.get(PROMO.stripClosedKey) === "1") { const strip = $("#promoStrip"); if (strip) strip.hidden = true; }
    window.addEventListener("resize", syncTabHeight);
    loadRecMeta();
    renderInstallCard();
    /* 홈 화면 바로가기(?start=exam|parts) */
    try {
      const sp = (window.URLSearchParams && location.search) ? new URLSearchParams(location.search) : null;
      const start = sp && sp.get("start");
      if (start === "parts") { show("parts"); renderParts(); }
      else if (start === "exam") { startExam(false); }
    } catch (e) {}
    if (navigator.storage && navigator.storage.persist) {
      /* 녹음이 저장 공간 정리로 지워지지 않게 요청 (거부되면 무시) */
      navigator.storage.persist().catch(() => {});
    }
  }
  init();

  /* 테스트용 최소 노출 (앱 동작에는 영향 없음) */
  window.SJPT_APP = { state, REC, SUB, settings, pickExam, startExam, feedbackPayload, sessionKey };
})();
