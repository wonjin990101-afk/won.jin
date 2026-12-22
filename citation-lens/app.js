/*
 * 협찬 빼고 보세요 — app.js
 * 라우터, 화면 상태, GenRank API 연결(로컬 서버 프록시), 링크 검증, 체크리스트·저장소.
 */
(function () {
  'use strict';

  var Core = window.LensCore;
  var DEMO = window.CITATION_LENS_DEMO;
  var app = document.getElementById('app');
  var dialog = document.getElementById('connect-dialog');
  var toastEl = document.getElementById('toast');
  var toastTimer = null;

  window.__lensErrors = [];
  window.addEventListener('error', function (e) { try { window.__lensErrors.push(String(e.message || e.error || 'error')); } catch (x) {} });
  window.addEventListener('unhandledrejection', function (e) { try { window.__lensErrors.push(String((e.reason && e.reason.message) || e.reason || 'rejection')); } catch (x) {} });

  var DEFAULT_TITLE = '협찬 빼고 보세요 — AI 추천 출처 속 대가성 협찬·제휴 링크 실측 필터';
  var DEFAULT_DESC = 'AI 추천에 달린 출처 원문을 서버가 직접 열어 공정위 협찬 문구·제휴 링크·2년 넘은 옛날 글을 걸러냅니다. GenRank.com 공개 데이터 기반.';
  var LS_CHECKS = 'cl_checks_v1';
  var LS_SAVED = 'cl_saved_v1';
  var LS_LIVE = 'cl_live_v1:';
  var LS_BASELINE = 'cl_baseline_v1';
  var LS_FEATURED = 'cl_featured_v1:';
  var LS_CATNAME = 'cl_catname_v1:';
  var LS_PREV = 'cl_prev_v1:'; // 질문+전주(week_start)별 직전 주 스냅샷 캐시(지난 주 수치는 바뀌지 않아 오래 보관)
  var LS_AUDIT = 'cl_audit_v1:'; // 질문별 인용 원문 구조 실측 캐시(JSON-LD·수치 표·canonical)
  var LS_PUBLISHED = 'cl_published_v1'; // 발행 완료 체크 → 다음 주 월요일 인용 반영 추적 기록(발행일·기준 측정 주·타겟 도메인·기준점)
  var FEATURED_TTL_MS = 12 * 60 * 60 * 1000; // 첫 화면 실응답 질문 캐시 12시간
  var FRESH_RAW_MS = 5 * 60 * 1000; // 방금 불러온 응답은 보고서에서 다시 호출하지 않음(한도 절약)

  var state = {
    serverAvailable: false,
    connected: false,
    keySource: null,
    limits: null,
    current: null,
    baseline: null,
    featured: null,
    liveSearch: { query: '', categories: null, category: null, questions: null, loading: false, error: null },
    lastSearchQuery: '',
    audits: {},
    currentAuditKey: null
  };

  // ── 유틸 ────────────────────────────────────────────────────────────────
  function isHttp() { return /^https?:$/.test(location.protocol); }
  // 서버 없는 정적 호스팅(GitHub Pages 등)에서는 해시 라우팅 체험 모드만 동작합니다.
  function isServer() { return isHttp() && !window.__CITATION_LENS_STATIC__; }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function storeGet(key, fallback) { try { var v = localStorage.getItem(key); return v == null ? fallback : JSON.parse(v); } catch (e) { return fallback; } }
  function storeSet(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; } }
  function storeRemove(key) { try { localStorage.removeItem(key); } catch (e) {} }
  // YYYY-MM-DD에 일수를 더해 YYYY-MM-DD를 돌려준다 (전주 계산: addDaysISO(weekStart, -7))
  function addDaysISO(iso, days) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    if (!m) return '';
    var d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + days));
    return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
  }
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 2400);
  }
  function copyText(text, okMsg) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.top = '-1000px';
      document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      toast(ok ? (okMsg || '복사했습니다') : '복사하지 못했습니다. 직접 선택해 복사해 주세요.');
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg || '복사했습니다'); }, fallback);
    } else { fallback(); }
  }
  function setMeta(meta) {
    document.title = meta.title || DEFAULT_TITLE;
    function set(sel, attr, val) { var el = document.head.querySelector(sel); if (el && val != null) el.setAttribute(attr, val); }
    set('meta[name="description"]', 'content', meta.desc || DEFAULT_DESC);
    set('meta[property="og:title"]', 'content', meta.title || DEFAULT_TITLE);
    set('meta[property="og:description"]', 'content', meta.desc || DEFAULT_DESC);
    set('meta[property="og:url"]', 'content', meta.url || (isHttp() ? location.origin + location.pathname : ''));
    set('meta[name="twitter:title"]', 'content', meta.title || DEFAULT_TITLE);
    set('meta[name="twitter:description"]', 'content', meta.desc || DEFAULT_DESC);
    set('link[rel="canonical"]', 'href', meta.canonical || (isHttp() ? location.origin + location.pathname : './'));
  }

  // ── 라우터 ──────────────────────────────────────────────────────────────
  function getRoute() {
    if (!isServer()) {
      var h = (location.hash || '').replace(/^#/, '');
      var m = h.match(/^\/q\/([a-z0-9\-]+)/i);
      return m ? { name: 'report', slug: m[1] } : { name: 'landing' };
    }
    var m2 = location.pathname.match(/^\/q\/([a-z0-9\-]+)\/?$/i);
    if (m2) return { name: 'report', slug: m2[1] };
    return { name: 'landing' };
  }
  function navigate(path, opts) {
    opts = opts || {};
    if (!isServer()) {
      var hash = '#' + path;
      if (opts.replace) history.replaceState(null, '', hash);
      else location.hash = hash;
      if (opts.replace) renderRoute();
      return;
    }
    if (opts.replace) history.replaceState({}, '', path);
    else history.pushState({}, '', path);
    renderRoute();
  }
  function reportHref(slug) { return isServer() ? '/q/' + slug : '#/q/' + slug; }

  window.addEventListener('popstate', function () { renderRoute(); });
  window.addEventListener('hashchange', function () { if (!isServer()) renderRoute(); });

  // ── 체크리스트·저장한 질문 ───────────────────────────────────────────────
  function getChecksFor(slug) {
    var all = storeGet(LS_CHECKS, {});
    return (all && all[slug]) || {};
  }
  function setChecksFor(slug, obj) {
    var all = storeGet(LS_CHECKS, {}) || {};
    all[slug] = obj;
    storeSet(LS_CHECKS, all);
  }
  function getSaved() {
    var arr = storeGet(LS_SAVED, []);
    return Array.isArray(arr) ? arr : [];
  }
  function isSavedSlug(slug) { return getSaved().some(function (s) { return s && s.slug === slug; }); }
  function toggleSaved() {
    var r = state.current;
    if (!r) return;
    var slug = r.question.slug;
    var saved = getSaved();
    var idx = saved.findIndex(function (s) { return s && s.slug === slug; });
    if (idx >= 0) {
      saved.splice(idx, 1);
      toast('저장을 해제했습니다');
    } else {
      saved.unshift({
        slug: slug, text: r.question.text,
        week: r.demo ? (r.weekLabel || '2026-52') + '주' : (r.weekStart || ''),
        category: (r.question.categoryNames && r.question.categoryNames[0]) || '',
        source: r.demo ? 'demo' : 'live',
        savedAt: Date.now(),
        snapshot: Core.snapshotOf(r)
      });
      toast('질문을 저장했습니다 — 측정 주가 바뀌면 변화를 보여 드립니다');
    }
    storeSet(LS_SAVED, saved.slice(0, 30));
    var btn = document.querySelector('[data-action="bookmark"]');
    if (btn) {
      var on = isSavedSlug(slug);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.textContent = on ? '저장됨 ✓' : '질문 저장';
    }
  }

  // 첫 화면 질문 행에서 바로 '저장하고 매주 추적' — 이 시점 스냅샷을 내 기준점으로 저장
  function findReportForSlug(slug) {
    if (state.featured && state.featured.items) {
      var f = state.featured.items.filter(function (r) { return r.question.slug === slug; })[0];
      if (f) return f;
    }
    if (DEMO.questions[slug]) return Core.analyze(DEMO.questions[slug], { source: 'demo', baseline: DEMO.baseline });
    var lc = getLiveCache(slug) || getFeaturedCache(slug);
    if (lc && lc.raw) { try { return Core.analyze(lc.raw, { source: 'live', baseline: state.baseline || DEMO.baseline }); } catch (e) {} }
    return null;
  }
  function saveFromRow(slug) {
    if (!slug) return;
    if (isSavedSlug(slug)) { toast('이미 저장한 질문입니다 — 내 기준점으로 추적 중'); return; }
    var r = findReportForSlug(slug);
    if (!r) { toast('질문 정보를 찾지 못했습니다'); return; }
    var saved = getSaved();
    saved.unshift({
      slug: slug, text: r.question.text,
      week: r.demo ? (r.weekLabel || '2026-52') + '주' : (r.weekStart || ''),
      category: (r.question.categoryNames && r.question.categoryNames[0]) || '',
      source: r.demo ? 'demo' : 'live',
      savedAt: Date.now(),
      snapshot: Core.snapshotOf(r)
    });
    storeSet(LS_SAVED, saved.slice(0, 30));
    toast('질문을 저장했습니다 — 이 시점이 내 기준점이 되어 다음 측정 주에 변화를 보여 드립니다');
    renderLandingView();
  }

  // ── 발행 완료 체크 → 다음 주 월요일 인용 반영 추적 (.ics 리마인더) ─────────
  function getPublished() {
    var arr = storeGet(LS_PUBLISHED, []);
    return Array.isArray(arr) ? arr : [];
  }
  function getPublishedFor(slug) {
    return getPublished().filter(function (p) { return p && p.slug === slug; })[0] || null;
  }
  function reportForSlug(slug) {
    if (state.current && state.current.question && state.current.question.slug === slug) return state.current;
    return findReportForSlug(slug);
  }
  function buildPublishedEntry(slug, report, targetDomain) {
    var weekStart = report.weekStart || (report.demo ? '2026-12-20' : '');
    var snap = Core.snapshotOf(report);
    var audit = auditSummaryForSlug(slug, report);
    var domainCounts = {};
    (report.metrics.domainList || []).forEach(function (d) { domainCounts[d.domain] = d.count; });
    return {
      slug: slug, text: report.question.text, url: report.question.url, categoryUrl: report.question.categoryUrl || '',
      publishedAt: Core.kstToday(), weekStart: weekStart,
      nextDate: Core.nextTrackingISO(weekStart, Core.kstToday()),
      targetDomain: Core.normalizeDomain(targetDomain || ''),
      snapshot: snap, domainCounts: domainCounts,
      audit: audit ? {
        total: audit.total, ok: audit.ok, withFaq: audit.withFaq, withTable: audit.withTable,
        withCanonical: audit.withCanonical, withMetaDescription: audit.withMetaDescription,
        opportunities: (audit.opportunities || []).length, auditedAt: audit.auditedAt || null
      } : null
    };
  }
  function rerenderCurrent() {
    if (state.current && getRoute().name === 'report') renderReportHtml(state.current, '');
    else renderLandingView();
  }
  function markPublished(slug, targetDomain) {
    if (!slug) return;
    if (getPublishedFor(slug)) { toast('이미 발행 완료로 추적 중입니다'); return; }
    var r = reportForSlug(slug);
    if (!r) { toast('질문 정보를 찾지 못했습니다'); return; }
    var list = getPublished();
    var entry = buildPublishedEntry(slug, r, targetDomain);
    list.unshift(entry);
    storeSet(LS_PUBLISHED, list.slice(0, 30));
    toast('발행 완료로 기록했습니다 — 다음 주 월요일(' + entry.nextDate + ') 재측정 알림 .ics를 내려받으세요');
    rerenderCurrent();
  }
  function setPublishedDomain(slug, value) {
    var list = getPublished();
    var i = list.findIndex(function (p) { return p && p.slug === slug; });
    if (i < 0) return;
    var dom = Core.normalizeDomain(value || '');
    if ((list[i].targetDomain || '') === dom) return;
    list[i].targetDomain = dom;
    storeSet(LS_PUBLISHED, list);
    rerenderCurrent();
  }
  function removePublished(slug) {
    var list = getPublished().filter(function (p) { return p && p.slug !== slug; });
    storeSet(LS_PUBLISHED, list);
    toast('발행 추적을 해제했습니다');
    rerenderCurrent();
  }
  function downloadIcs(slug) {
    var e = getPublishedFor(slug);
    if (!e) { toast('발행 완료 기록이 없습니다 — 먼저 발행 완료 · 다음 주 추적을 눌러 주세요'); return; }
    var ics = Core.buildTrackingIcs(e);
    downloadText(ics.filename, ics.text, 'text/calendar');
  }
  function enrichedPublished() {
    return getPublished().map(function (p) {
      if (!p || !p.slug) return p;
      var out = Object.assign({}, p);
      var rep = reportForSlug(p.slug);
      if (rep) {
        var as = auditSummaryForSlug(p.slug, rep);
        out.track = Core.trackingState(p, rep, as || null);
      }
      return out;
    });
  }
  function publishedForReport(report, audit) {
    var p = getPublishedFor(report.question.slug);
    if (!p) return null;
    var out = Object.assign({}, p);
    out.track = Core.trackingState(p, report, (audit && audit.status === 'ok') ? audit.summary : null);
    return out;
  }

  // ── 저장 스냅샷 · 측정 주 변화(diff) ──────────────────────────────────────
  function selfUrl() {
    if (!state.current) return '';
    var slug = state.current.question.slug;
    return isServer() ? location.origin + '/q/' + slug : location.href.split('#')[0] + '#/q/' + slug;
  }
  function currentSnapshotForSlug(s) {
    if (state.current && state.current.question.slug === s.slug) return Core.snapshotOf(state.current);
    try {
      if (s.source === 'live') {
        var lc = getLiveCache(s.slug) || getFeaturedCache(s.slug);
        if (lc && lc.raw) return Core.snapshotOf(Core.analyze(lc.raw, { source: 'live', baseline: state.baseline || DEMO.baseline }));
      }
      if (DEMO.questions[s.slug]) return Core.snapshotOf(Core.analyze(DEMO.questions[s.slug], { source: 'demo', baseline: DEMO.baseline }));
      var c2 = getLiveCache(s.slug) || getFeaturedCache(s.slug);
      if (c2 && c2.raw) return Core.snapshotOf(Core.analyze(c2.raw, { source: 'live', baseline: state.baseline || DEMO.baseline }));
    } catch (e) {}
    return null;
  }
  function enrichedSaved() {
    return getSaved().map(function (s) {
      if (!s || !s.slug) return s;
      var out = Object.assign({}, s);
      if (s.snapshot) {
        var cur = currentSnapshotForSlug(s);
        if (cur) {
          var d = Core.diffSnapshots(s.snapshot, cur);
          if (d && !d.sameWeek) out.diff = d;
        }
      }
      return out;
    });
  }
  function diffForReport(report) {
    var slug = report.question.slug;
    var entry = getSaved().filter(function (s) { return s && s.slug === slug; })[0];
    if (!entry || !entry.snapshot) return null;
    var d = Core.diffSnapshots(entry.snapshot, Core.snapshotOf(report));
    return (d && !d.sameWeek) ? d : null;
  }
  function refreshSnapshot() {
    var r = state.current;
    if (!r) return;
    var saved = getSaved();
    var i = saved.findIndex(function (s) { return s && s.slug === r.question.slug; });
    if (i < 0) return;
    saved[i].snapshot = Core.snapshotOf(r);
    saved[i].week = r.demo ? (r.weekLabel || '2026-52') + '주' : (r.weekStart || '');
    storeSet(LS_SAVED, saved);
    renderReportHtml(r, '');
    toast('저장한 스냅샷을 이번 측정 주 수치로 갱신했습니다');
  }
  function updateChecklistCount() {
    var el = document.querySelector('[data-ck-count]');
    var items = $all('.ck-item');
    if (!items.length) return;
    var done = items.filter(function (li) { return li.classList.contains('is-done'); }).length;
    if (el) el.textContent = done + ' / ' + items.length + ' 확인함';
  }

  // ── API 연결 상태 ───────────────────────────────────────────────────────
  function updateConnUI() {
    $all('[data-mode-label]').forEach(function (el) {
      el.textContent = state.connected ? 'GenRank API 연결됨' : '체험 모드 · API 연결';
    });
    $all('.conn-btn').forEach(function (b) { b.classList.toggle('is-on', state.connected); });
  }
  async function initServer() {
    if (!isServer()) { state.serverAvailable = false; return; }
    try {
      var res = await fetch('/api/status', { cache: 'no-store' });
      if (!res.ok) throw new Error('no api');
      var data = await res.json();
      state.serverAvailable = !!data.ok;
      state.connected = !!data.connected;
      state.keySource = data.keySource || null;
      state.limits = data.limits || null;
    } catch (e) {
      state.serverAvailable = false; state.connected = false;
    }
  }
  function limitsLine() {
    var l = state.limits;
    if (!l) return '';
    var parts = [];
    if (l.perMinute != null) parts.push('분당 ' + l.perMinute + '건');
    if (l.perDay != null) parts.push('하루 ' + Core.num(l.perDay) + '건');
    if (l.perMonth != null) parts.push('한 달 ' + Core.num(l.perMonth) + '건');
    var rem = [];
    if (l.remaining) {
      if (l.remaining.minute != null) rem.push('이번 분 남음 ' + l.remaining.minute);
      if (l.remaining.day != null) rem.push('오늘 남음 ' + Core.num(l.remaining.day));
      if (l.remaining.month != null) rem.push('이번 달 남음 ' + Core.num(l.remaining.month));
    }
    return parts.join(' · ') + (rem.length ? ' — ' + rem.join(' · ') : '');
  }
  function captureLimits(res) {
    if (!res || !res.headers) return;
    var h = res.headers;
    var perMinute = parseInt(h.get('x-ratelimit-limit') || '', 10);
    var minRemain = parseInt(h.get('x-ratelimit-remaining') || '', 10);
    var dayLimit = parseInt(h.get('x-quota-limit') || '', 10);
    var dayRemain = parseInt(h.get('x-quota-remaining') || '', 10);
    var monthLimit = parseInt(h.get('x-quota-month-limit') || '', 10);
    var monthRemain = parseInt(h.get('x-quota-month-remaining') || '', 10);
    var next = state.limits || {};
    next.remaining = next.remaining || {};
    if (isFinite(perMinute)) next.perMinute = perMinute;
    if (isFinite(minRemain)) next.remaining.minute = minRemain;
    if (isFinite(dayLimit)) next.perDay = dayLimit;
    if (isFinite(dayRemain)) next.remaining.day = dayRemain;
    if (isFinite(monthLimit)) next.perMonth = monthLimit;
    if (isFinite(monthRemain)) next.remaining.month = monthRemain;
    state.limits = next;
  }

  async function apiGet(path, opts) {
    opts = opts || {};
    var ms = opts.timeout || 15000;
    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = null;
    if (ctrl) timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, ms);
    var res;
    try {
      res = await fetch('/api/genrank/' + path, { headers: { 'Accept': 'application/json', 'x-citationlens-refresh': opts.refresh ? '1' : '0' }, cache: 'no-store', signal: ctrl ? ctrl.signal : undefined });
    } catch (e) {
      if (timer) clearTimeout(timer);
      var ne = new Error((e && e.name === 'AbortError') ? '응답 시간 초과' : '네트워크 오류');
      ne.code = (e && e.name === 'AbortError') ? 'TIMEOUT' : 'NETWORK';
      throw ne;
    }
    if (timer) clearTimeout(timer);
    captureLimits(res);
    var data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    if (!res.ok) {
      var err = new Error((data && data.error) || ('GenRank API 오류 (' + res.status + ')'));
      err.code = (data && data.code) || ('HTTP_' + res.status);
      err.status = res.status;
      err.retryAfter = (data && data.retry_after_seconds) || parseInt(res.headers.get('retry-after') || '', 10) || null;
      throw err;
    }
    if (data == null) {
      // 200이지만 본문이 비어 있거나 JSON이 아닌 경우 → 빈 결과(EMPTY) 상태
      throw Object.assign(new Error('응답 본문이 비어 있습니다.'), { code: 'EMPTY' });
    }
    return data;
  }

  // ── 오류 상태별 UI 안내 (시간 초과 · 빈 결과 · 요청 실패 429/502/503 · 네트워크) ──
  // 코드별로 [제목, 이용자 안내문, 다시 시도 버튼]을 한 곳에 모아 두고
  // 화면(첫 화면·검색·질문 목록·보고서·링크 검증)마다 같은 errorPanelHtml()로 그린다.
  var ERROR_STATES = {
    TIMEOUT: { title: '응답 시간 초과', retry: '다시 시도' },
    EMPTY: { title: '빈 결과', retry: '다시 시도' },
    RATE_LIMITED: { title: '요청 한도 초과 (429)', retry: '다시 시도' },
    QUOTA_EXCEEDED: { title: '한도 소진 (429)', retry: '다시 시도' },
    NETWORK: { title: '요청 실패 — 네트워크 오류', retry: '다시 시도' },
    UPSTREAM_ERROR: { title: '요청 실패 — GenRank.com 연결 오류 (502)', retry: '다시 시도' },
    UNAVAILABLE: { title: '요청 실패 — 인덱스 응답 없음 (503)', retry: '다시 시도' },
    NO_KEY: { title: 'API 키 없음', retry: 'API 키 연결' },
    UNAUTHORIZED: { title: 'API 키 거부 (401)', retry: '다시 시도' },
    NOT_FOUND: { title: '질문을 찾지 못함 (404)', retry: '다시 시도' },
    UNKNOWN: { title: '요청 실패', retry: '다시 시도' }
  };
  function errorCodeOf(err) {
    if (!err) return 'UNKNOWN';
    if (err.code === 'HTTP_502') return 'UPSTREAM_ERROR';
    if (err.code === 'HTTP_503') return 'UNAVAILABLE';
    if (err.code === 'HTTP_504') return 'TIMEOUT';
    if (err.code === 'HTTP_404') return 'NOT_FOUND';
    if (err.code === 'HTTP_401') return 'UNAUTHORIZED';
    if (err.code === 'HTTP_429') return 'RATE_LIMITED';
    if (ERROR_STATES[err.code]) return err.code;
    return err.status ? 'HTTP_' + err.status : 'UNKNOWN';
  }
  function errMessage(err) {
    if (!err) return '알 수 없는 오류가 발생했습니다.';
    var code = errorCodeOf(err);
    if (code === 'NO_KEY') return 'GenRank API 키가 연결되어 있지 않습니다. 상단의 ‘체험 모드 · API 연결’에서 키를 연결해 주세요.';
    if (code === 'RATE_LIMITED') return '이번 분 요청 한도를 넘었습니다.' + (err.retryAfter ? ' ' + err.retryAfter + '초 뒤에 다시 시도해 주세요.' : ' 잠시 뒤 다시 시도해 주세요.');
    if (code === 'QUOTA_EXCEEDED') return '오늘 또는 이번 달 API 한도를 다 썼습니다.' + (err.retryAfter ? ' ' + Math.ceil(err.retryAfter / 60) + '분 뒤에 다시 시도해 주세요.' : ' 내일 다시 시도해 주세요.');
    if (code === 'UNAUTHORIZED') return 'GenRank API 키가 거부되었습니다. 키를 다시 확인해 주세요. (' + err.message + ')';
    if (code === 'TIMEOUT') return '응답 시간 초과 — 응답이 정해진 시간(15초) 안에 오지 않았습니다. Render 무료 서버가 절전에서 깨는 중이면 첫 요청이 최대 50초 걸릴 수 있습니다. 잠시 뒤 다시 시도해 주세요.';
    if (code === 'NETWORK') return '요청 실패 — 네트워크에 연결하지 못했습니다. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.';
    if (code === 'EMPTY') return '빈 결과 — GenRank API가 빈 결과를 돌려줬습니다. 잠시 뒤 다시 시도해 주세요.';
    if (code === 'UPSTREAM_ERROR') return '요청 실패 — GenRank.com API에 연결하지 못했습니다(502). 서버가 잠시 과부하이거나 네트워크가 끊겼을 수 있습니다. 잠시 뒤 다시 시도해 주세요.';
    if (code === 'UNAVAILABLE') return '요청 실패 — GenRank 인덱스가 지금 응답하지 않습니다(503). 잠시 뒤 다시 시도해 주세요.';
    if (code === 'NOT_FOUND') return 'GenRank 인덱스에서 이 질문을 찾지 못했습니다.';
    return err.message || '요청에 실패했습니다.';
  }
  function errorStateInfo(err) {
    var code = errorCodeOf(err);
    var st = ERROR_STATES[code] || ERROR_STATES.UNKNOWN;
    return { code: code, title: st.title, message: errMessage(err), retry: st.retry };
  }
  function errorPanelHtml(err, opts) {
    opts = opts || {};
    var info = errorStateInfo(err);
    return '<div class="error-state lr-error" data-error-code="' + Core.attr(info.code) + '" role="alert">' +
      '<p class="error-title">' + Core.esc(info.title) + '</p>' +
      '<p class="error-msg">' + Core.esc(info.message) + '</p>' +
      (opts.retryAction ? '<div class="lr-actions"><button class="btn btn-primary btn-sm" type="button" data-action="' + Core.attr(opts.retryAction) + '"' + (opts.retryAttrs || '') + '>' + Core.esc(opts.retryLabel || info.retry) + '</button>' + (opts.extra || '') + '</div>' : '') +
    '</div>';
  }

  // ── 연결 다이얼로그 ─────────────────────────────────────────────────────
  function setConnectMsg(text, cls) {
    var el = document.getElementById('connect-msg');
    if (!el) return;
    el.textContent = text || '';
    el.className = 'dialog-msg' + (cls ? ' is-' + cls : '');
  }
  function refreshDialog() {
    var field = document.getElementById('connect-key-field');
    var submit = document.getElementById('connect-submit');
    var disc = document.getElementById('disconnect-btn');
    if (!field || !submit || !disc) return;
    if (!state.serverAvailable) {
      field.hidden = true; submit.hidden = true; disc.hidden = true;
      setConnectMsg('지금은 서버 없이 열린 체험 모드입니다. 프로젝트 폴더에서 `node server.js`를 실행한 뒤 http://localhost:8787 로 열면 GenRank API 키 연결과 링크 검증을 쓸 수 있습니다.', 'error');
      return;
    }
    field.hidden = false; submit.hidden = false;
    disc.hidden = !(state.connected && state.keySource === 'memory');
    if (state.connected) {
      setConnectMsg('연결됨' + (state.keySource === 'env' ? ' (서버 환경변수 GENRANK_API_KEY)' : '') + (limitsLine() ? ' — ' + limitsLine() : '') + '. 이제 질문·카테고리를 검색할 수 있습니다.', 'ok');
    } else {
      setConnectMsg('아직 체험 모드입니다. grk_로 시작하는 GenRank API 키를 넣으면 실응답으로 분석합니다.', '');
    }
  }
  function openConnect() {
    if (!dialog) return;
    refreshDialog();
    if (typeof dialog.showModal === 'function') { if (!dialog.open) dialog.showModal(); }
    else { dialog.setAttribute('open', ''); }
    var inp = document.getElementById('api-key');
    if (inp && !inp.hidden) { setTimeout(function () { inp.focus(); }, 30); }
  }
  function closeConnect() { if (dialog && dialog.open) dialog.close(); }

  async function submitConnect(e) {
    e.preventDefault();
    var inp = document.getElementById('api-key');
    var btn = document.getElementById('connect-submit');
    var key = (inp && inp.value || '').trim();
    if (!/^grk_[A-Za-z0-9_\-]{8,}$/.test(key)) {
      setConnectMsg('키 형식이 올바르지 않습니다. GenRank.com에서 발급한 grk_로 시작하는 키를 넣어 주세요.', 'error');
      if (inp) inp.focus();
      return;
    }
    btn.disabled = true; btn.textContent = '확인 중…';
    setConnectMsg('GenRank.com에 키를 확인하는 중…', '');
    try {
      var res = await fetch('/api/key', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: key }) });
      var data = null; try { data = await res.json(); } catch (x) {}
      if (!res.ok || !data || !data.ok) {
        var m = (data && data.error) ? data.error : ('연결에 실패했습니다 (' + res.status + ')');
        setConnectMsg(m, 'error');
        if (inp) inp.value = '';
        return;
      }
      state.connected = true; state.keySource = data.keySource || 'memory'; state.limits = data.limits || null;
      if (inp) inp.value = '';
      setConnectMsg('연결됨 — GenRank.com API가 키를 확인했습니다.' + (limitsLine() ? ' ' + limitsLine() : ''), 'ok');
      updateConnUI();
      toast('GenRank API에 연결했습니다');
      setTimeout(function () { closeConnect(); renderRoute(); }, 500);
    } catch (err) {
      setConnectMsg('서버에 연결하지 못했습니다. 로컬 서버(node server.js)가 실행 중인지 확인해 주세요.', 'error');
    } finally {
      btn.disabled = false; btn.textContent = '연결하고 확인';
    }
  }
  async function disconnectKey() {
    var disc = document.getElementById('disconnect-btn');
    if (disc) disc.disabled = true;
    try {
      var res = await fetch('/api/key', { method: 'DELETE' });
      var data = null; try { data = await res.json(); } catch (x) {}
      state.connected = !!(data && data.connected);
      state.keySource = (data && data.keySource) || null;
      state.limits = (data && data.limits) || null;
      updateConnUI();
      refreshDialog();
      toast(state.connected ? '서버 키로 계속 연결되어 있습니다' : '연결을 해제했습니다');
    } catch (e) {
      setConnectMsg('연결 해제에 실패했습니다.', 'error');
    } finally {
      if (disc) disc.disabled = false;
    }
  }

  // ── 랜딩 ────────────────────────────────────────────────────────────────
  function filterDemoRows(q) {
    var query = String(q || '').trim().toLowerCase();
    var panels = $all('[data-q-panel]');
    var rows = $all('[data-demo-row]');
    var visible = 0;
    panels.forEach(function (p) {
      var text = (p.getAttribute('data-qtext') || p.getAttribute('data-q-title') || '').toLowerCase();
      var ok = !query || text.indexOf(query) !== -1;
      p.hidden = !ok;
      if (ok) visible++;
    });
    if (!panels.length) {
      rows.forEach(function (row) {
        var text = row.getAttribute('data-qtext') || '';
        var ok = !query || text.indexOf(query) !== -1;
        row.hidden = !ok;
        if (ok) visible++;
      });
    } else {
      rows.forEach(function (row) { row.hidden = true; });
    }
    var noRes = $('[data-no-result]');
    if (noRes) noRes.hidden = visible > 0 || !$('[data-demo-section]');
    return visible;
  }
  // 협찬·제휴 표기 원문 가리기 (기본 켜짐)
  function CA2(panel) { return $all('[data-src-row][data-readable="1"][data-sponsored="0"]', panel); }
  function applySponsoredFilter(hide) {
    var toggled = $all('[data-src-row][data-sponsored="1"]');
    toggled.forEach(function (r) { r.hidden = !!hide; });
    var total = $all('[data-src-row]').length;
    var countEl = $('[data-filter-count]');
    if (countEl) countEl.textContent = hide
      ? ('표시 중 — 전체 ' + total + '곳 · 협찬·제휴 ' + toggled.length + '곳 숨김')
      : ('표시 중 — 전체 ' + total + '곳 · 협찬·제휴 ' + toggled.length + '곳 표시');
    var cb = $('[data-filter-sponsored]');
    if (cb) cb.checked = !!hide;
  }
  function renderLandingView() {
    state.current = null;
    setMeta({ title: DEFAULT_TITLE, desc: DEFAULT_DESC, url: isServer() ? location.origin + '/' : (isHttp() ? location.origin + location.pathname : ''), canonical: isServer() ? location.origin + '/' : (isHttp() ? location.origin + location.pathname : './') });
    if (isServer()) {
      var firstSlug = (DEMO.order && DEMO.order[0]) || '';
      var ogHome = location.origin + '/og/' + firstSlug + '.svg';
      var oiHome = document.head.querySelector('meta[property="og:image"]'); if (oiHome) oiHome.setAttribute('content', ogHome);
      var tiHome = document.head.querySelector('meta[name="twitter:image"]'); if (tiHome) tiHome.setAttribute('content', ogHome);
    }
    var auditSummaries = {};
    if (state.featured && state.featured.items) {
      state.featured.items.forEach(function (r) { var s = auditSummaryForSlug(r.question.slug, r); if (s) auditSummaries[r.question.slug] = s; });
    }
    app.innerHTML = Core.renderLanding(DEMO, { connected: state.connected, saved: enrichedSaved(), published: enrichedPublished(), featured: state.featured, auditSummaries: auditSummaries });
    updateConnUI();
    applySponsoredFilter(true); // 협찬·제휴 표기 원문 가리기 기본 켜짐
    var input = document.getElementById('q');
    if (input && state.lastSearchQuery) { input.value = state.lastSearchQuery; filterDemoRows(state.lastSearchQuery); }
    if (state.connected) {
      if (!state.featured || (state.featured.status !== 'ok' && state.featured.status !== 'partial')) {
        loadFeaturedLive(false);
      } else {
        applyFeaturedToDom();
      }
    }
    if (state.connected && state.liveSearch.query) {
      restoreLiveSearchUI();
    }
  }

  // ── 첫 화면 실시간(GenRank API) 질문 ─────────────────────────────────────
  function getFeaturedCache(slug) { return storeGet(LS_FEATURED + slug, null); }
  function setFeaturedCache(slug, obj) { try { return storeSet(LS_FEATURED + slug, obj); } catch (e) { return false; } }
  function getCategoryName(key) { var c = storeGet(LS_CATNAME + key, null); return (c && c.name) ? c.name : null; }
  function rememberCategoryName(key, name) { if (key && name) storeSet(LS_CATNAME + key, { name: name, at: Date.now() }); }

  // ── 전주(직전 측정 주) 스냅샷 — 저장 전에도 주간 변화 프리뷰를 보여 준다 ─────
  function getPrevCache(slug) { return storeGet(LS_PREV + slug, null); }
  function prevSnapshotSync(slug, curWeekStart) {
    if (!curWeekStart) return null;
    var prevWeek = addDaysISO(curWeekStart, -7);
    var c = getPrevCache(slug);
    if (c && c.week === prevWeek && c.snapshot && c.snapshot.weekStart === prevWeek) return c.snapshot;
    if (DEMO.prevSnapshots && DEMO.prevSnapshots[slug] && DEMO.prevSnapshots[slug].weekStart === prevWeek) return DEMO.prevSnapshots[slug];
    return null;
  }
  async function ensurePrevSnapshot(slug, curWeekStart) {
    if (!curWeekStart) return null;
    var prevWeek = addDaysISO(curWeekStart, -7);
    var cached = getPrevCache(slug);
    if (cached && cached.week === prevWeek && cached.snapshot) return cached.snapshot;
    if (!state.connected || !isServer()) {
      return (DEMO.prevSnapshots && DEMO.prevSnapshots[slug] && DEMO.prevSnapshots[slug].weekStart === prevWeek) ? DEMO.prevSnapshots[slug] : null;
    }
    try {
      var raw = await apiGet('questions/' + encodeURIComponent(slug) + '/results?language=ko&week=' + encodeURIComponent(prevWeek), { timeout: 20000 });
      if (!raw || !raw.question) throw Object.assign(new Error('빈 결과'), { code: 'EMPTY' });
      var rep = Core.analyze(raw, { source: 'live', baseline: state.baseline || DEMO.baseline });
      var snap = Core.snapshotOf(rep);
      snap.methodology = 'v' + String(rep.methodology || '').replace(/^v/, '');
      delete snap.savedAt;
      storeSet(LS_PREV + slug, { week: prevWeek, snapshot: snap, fetched_at: Date.now() });
      return snap;
    } catch (e) {
      return null; // 전주 조회 실패는 프리뷰만 빠지고 보고서는 정상 표시
    }
  }

  // 실시간 응답의 question에는 카테고리 이름(categoryNames)이 없다 — 카테고리 키로 이름을 한 번만 받아 채운다.
  async function resolveCategoryNames(raw) {
    try {
      var q = raw && raw.question;
      if (!q) return false;
      if (Array.isArray(q.categoryNames) && q.categoryNames.length) return false;
      var keys = Array.isArray(q.categories) ? q.categories : [];
      if (!keys.length) return false;
      var name = getCategoryName(keys[0]);
      if (!name) {
        try {
          var data = await apiGet('categories/' + encodeURIComponent(keys[0]) + '/questions?language=ko&limit=1');
          var cat = data && data.category;
          if (cat && (cat.name_ko || cat.name_en)) { name = cat.name_ko || cat.name_en; rememberCategoryName(keys[0], name); }
        } catch (e) { /* 이름 조회 실패는 보고서를 막지 않음 */ }
      }
      if (name) { q.categoryNames = [name]; return true; }
    } catch (e) {}
    return false;
  }

  async function loadFeaturedLive(force) {
    if (!state.connected || !isServer()) return;
    var slugs = DEMO.order.slice(0, 3);
    var now = Date.now();
    var rawBySlug = {}, atBySlug = {}, needFetch = [];
    slugs.forEach(function (slug) {
      var c = getFeaturedCache(slug);
      if (c && c.raw) {
        rawBySlug[slug] = c.raw;
        atBySlug[slug] = c.fetched_at || 0;
        if (force || !c.fetched_at || (now - c.fetched_at) > FEATURED_TTL_MS) needFetch.push(slug);
      } else {
        needFetch.push(slug);
      }
    });
    if (!Object.keys(rawBySlug).length) {
      state.featured = { status: 'loading', items: null, error: null, weekStart: null };
      applyFeaturedToDom();
    }
    var errors = 0, lastErr = null;
    if (needFetch.length) {
      try { await loadLiveBaseline(); } catch (e) {}
      await Promise.all(needFetch.map(function (slug) {
        return apiGet('questions/' + encodeURIComponent(slug) + '/results?language=ko', { timeout: 20000, refresh: !!force }).then(async function (raw) {
          if (!raw || !raw.question) throw Object.assign(new Error('질문 결과가 비어 있습니다.'), { code: 'EMPTY' });
          await resolveCategoryNames(raw);
          rawBySlug[slug] = raw;
          atBySlug[slug] = Date.now();
          var ws = raw.week_start || (raw.meta && raw.meta.week_start) || raw.question.week_start || null;
          setFeaturedCache(slug, { week_start: ws, fetched_at: atBySlug[slug], raw: raw });
          setLiveCache(slug, { week_start: ws, fetched_at: atBySlug[slug], raw: raw });
        }).catch(function (err) { errors++; lastErr = err; });
      }));
    }
    // 이전 캐시에 카테고리 이름이 없으면 스스로 보강(질문 결과는 다시 받지 않음)
    await Promise.all(Object.keys(rawBySlug).map(function (slug) {
      var raw = rawBySlug[slug];
      return resolveCategoryNames(raw).then(function (changed) {
        if (changed) {
          var ws = raw.week_start || (raw.meta && raw.meta.week_start) || raw.question.week_start || null;
          setFeaturedCache(slug, { week_start: ws, fetched_at: atBySlug[slug], raw: raw });
        }
      });
    }));
    // 전주(직전 측정 주) 스냅샷을 붙여 저장 전 주간 변화 프리뷰를 만든다
    var prevBySlug = {};
    await Promise.all(Object.keys(rawBySlug).map(function (slug) {
      var raw = rawBySlug[slug];
      var ws = raw.week_start || (raw.meta && raw.meta.week_start) || (raw.question && raw.question.week_start) || null;
      return ensurePrevSnapshot(slug, ws).then(function (snap) { if (snap) prevBySlug[slug] = snap; });
    }));
    var items = slugs.map(function (s) { return rawBySlug[s]; }).filter(Boolean).map(function (raw) {
      var rep = Core.analyze(raw, { source: 'live', baseline: state.baseline || DEMO.baseline });
      rep.prevSnapshot = prevBySlug[raw.question.slug] || null;
      return rep;
    });
    var ws0 = null;
    items.forEach(function (r) { if (r.weekStart && !ws0) ws0 = r.weekStart; });
    if (items.length) {
      state.featured = { status: errors ? 'partial' : 'ok', items: items, error: errors ? errMessage(lastErr) : null, weekStart: ws0 };
    } else {
      state.featured = { status: 'error', items: null, error: errMessage(lastErr), weekStart: null };
    }
    applyFeaturedToDom();
    if (errors && lastErr && lastErr.code === 'RATE_LIMITED' && items.length) {
      toast('일부 질문은 한도 초과로 불러오지 못했습니다 (' + (lastErr.retryAfter ? lastErr.retryAfter + '초 뒤 재시도' : '잠시 뒤 재시도') + ')');
    }
  }

  function applyFeaturedToDom() {
    var f = state.featured || {};
    var list = $('[data-featured-list]');
    if (!list) {
      // v1.6 첫 화면 — 실응답(featured)으로 질문 패널·실측 요약을 다시 그린다
      if ($('[data-q-panel]') && $('[data-facts-strip]')) {
        app.innerHTML = Core.renderLanding(DEMO, { connected: state.connected, saved: enrichedSaved(), published: enrichedPublished(), featured: state.featured, auditSummaries: {} });
        updateConnUI();
        applySponsoredFilter(true);
        filterDemoRows(state.lastSearchQuery);
      }
      return;
    }
    var titleEl = $('[data-featured-title]');
    var descEl = $('[data-featured-desc]');
    var statusEl = $('[data-featured-status]');
    var live = f.items && f.items.length;
    if (live) {
      list.innerHTML = f.items.map(function (r, i) { return Core.renderQuestionRow(r, { index: i + 1, live: true, prevSnapshot: r.prevSnapshot || null, saved: isSavedSlug(r.question.slug), auditSummary: auditSummaryForSlug(r.question.slug, r) }); }).join('');
      if (titleEl) titleEl.textContent = '지금 GenRank API가 답한 질문';
      if (descEl) descEl.textContent = '배포 서버가 GenRank API v2에서 지금 불러온 실응답입니다. 질문을 누르면 같은 응답으로 보고서를 엽니다.';
      if (statusEl) {
        statusEl.className = 'featured-status' + (f.status === 'partial' ? ' is-error' : ' is-ok');
        statusEl.innerHTML = '<i class="conn-dot" aria-hidden="true"></i>GenRank API 실응답 · 측정 주 ' + Core.esc(f.weekStart || '') + ' · ' + f.items.length + '개 질문' +
          (f.status === 'partial' && f.error ? ' — 일부 질문은 불러오지 못했습니다 (' + Core.esc(f.error) + ')' : '') +
          ' <button class="btn btn-ghost btn-sm" type="button" data-action="check-new-week" data-latest-week="' + Core.attr(f.weekStart || '') + '">새 측정 주 확인</button>' +
          ' <button class="btn btn-ghost btn-sm" type="button" data-action="retry-featured">새로고침</button>';
      }
    } else if (f.status === 'error') {
      if (statusEl) {
        statusEl.className = 'featured-status is-error';
        statusEl.innerHTML = 'GenRank API 실응답을 불러오지 못했습니다 — ' + Core.esc(f.error || '오류') + ' 아래 2026-52주 스냅샷을 표시합니다. <button class="btn btn-ghost btn-sm" type="button" data-action="retry-featured">다시 시도</button> <button class="btn btn-ghost btn-sm" type="button" data-action="check-new-week">새 측정 주 확인</button>';
      }
    } else if (f.status === 'loading') {
      if (statusEl) { statusEl.className = 'featured-status is-loading'; statusEl.innerHTML = 'GenRank API에서 실응답을 불러오는 중… <button class="btn btn-ghost btn-sm" type="button" data-action="check-new-week">새 측정 주 확인</button>'; }
    }
    filterDemoRows(state.lastSearchQuery);
    // 재방문 배너와 히어로 공략 기회 수치를 실응답 기준으로 다시 계산한다
    if (live) {
      var rv = $('[data-revisit-bar]');
      if (rv) rv.outerHTML = Core.renderRevisitRibbon(f.items, { published: enrichedPublished(), today: Core.kstToday() });
      var slot = $('[data-hero-opp-slot]');
      if (slot) {
        var sums = {};
        f.items.forEach(function (r) { var s = auditSummaryForSlug(r.question.slug, r); if (s) sums[r.question.slug] = s; });
        slot.innerHTML = Core.opportunityHeroCallout(Core.opportunityAggregate(f.items, sums));
      }
    }
  }

  // ── 새 측정 주 확인 → 응답 갱신 (GenRank /runs?language=ko로 최신 완료 주 확인) ──
  async function checkNewWeek(btn) {
    if (!isServer() || !state.connected) {
      toast('GenRank API를 연결하면 최신 측정 주를 확인해 자료를 갱신할 수 있습니다');
      return;
    }
    var label = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = '측정 주 확인 중…'; }
    try {
      var data = await apiGet('runs?language=ko&weeks=2');
      var runs = (data && data.runs) || [];
      var completed = runs.filter(function (r) { return r && r.status === 'completed' && (!r.scope || r.scope === 'national'); })
        .map(function (r) { return r.week_start; }).filter(Boolean).sort();
      var latest = completed[completed.length - 1] || null;
      if (!latest) throw Object.assign(new Error('완료된 측정 주를 찾지 못했습니다.'), { code: 'EMPTY' });
      var cur = null;
      if (state.current && state.current.weekStart) cur = state.current.weekStart;
      else if (state.featured && state.featured.weekStart) cur = state.featured.weekStart;
      if (cur && latest <= cur) {
        toast('최신 측정 주입니다 — ' + latest + ' (새 측정 주 없음)');
        return;
      }
      if (state.current && state.current.question) {
        var slug = state.current.question.slug;
        await fetchLiveReport(slug, { force: true });
        toast('새 측정 주 ' + latest + '로 보고서를 갱신했습니다');
      } else {
        await loadFeaturedLive(true);
        toast('새 측정 주 ' + latest + '로 첫 화면 질문을 갱신했습니다');
      }
    } catch (err) {
      toast('측정 주 확인 실패 — ' + errMessage(err));
    } finally {
      if (btn && document.body.contains(btn)) { btn.disabled = false; btn.textContent = label || '새 측정 주 확인'; }
    }
  }

  // ── GenRank 실시간 검색 ──────────────────────────────────────────────────
  function liveBox() { return $('[data-live-results]'); }
  function liveMsg(html) {
    var box = liveBox(); if (!box) return;
    box.hidden = false;
    box.innerHTML = '<div class="lr-head"><h2>GenRank.com 검색</h2><span class="lr-status">' + Core.esc(state.liveSearch.query || '') + '</span></div>' + html;
  }
  function renderLiveCategories(cats, query) {
    var html = '<div class="lr-head"><h2>GenRank.com 카테고리 검색</h2><span class="lr-status">‘' + Core.esc(query) + '’ · ' + cats.length + '개</span></div>' +
      '<p class="lr-status">카테고리를 고르면 질문 목록이 열립니다. 질문을 고르면 GenRank API에서 답변·인용을 불러와 분석합니다.</p>' +
      '<div class="lr-list">' + cats.map(function (c, i) {
        var nm = c.name_ko || c.name_en || c.key;
        var sub = '질문 ' + (c.questions != null ? Core.num(c.questions) : '-') + ' · 브랜드 ' + (c.brands != null ? Core.num(c.brands) : '-');
        return '<div class="lr-item"><button class="lr-btn" type="button" data-live-cat="' + Core.attr(c.key) + '">' +
          '<span class="q-no">' + String(i + 1).padStart(2, '0') + '</span>' +
          '<span class="lr-name">' + Core.esc(nm) + '</span>' +
          '<span class="lr-sub">' + Core.esc(sub) + '</span><span class="q-go" aria-hidden="true">→</span></button></div>';
      }).join('') + '</div>';
    liveMsg(html);
    state.liveSearch.categories = cats;
  }
  function renderLiveQuestions(questions, catName, catKey) {
    var html = '<div class="lr-head"><h2>' + Core.esc(catName) + ' 질문</h2><button class="btn btn-ghost btn-sm" type="button" data-live-back>← 카테고리로</button></div>' +
      '<div class="lr-list">' + questions.map(function (q, i) {
        var sub = q.intent ? ({ best: '추천', compare: '후보 검토', choose: '선택', transactional: '거래' }[q.intent] || q.intent) : '';
        return '<div class="lr-item"><button class="lr-btn" type="button" data-live-slug="' + Core.attr(q.slug) + '">' +
          '<span class="q-no">' + String(i + 1).padStart(2, '0') + '</span>' +
          '<span class="lr-name">' + Core.esc(q.text || q.slug) + '</span>' +
          (sub ? '<span class="lr-sub">' + Core.esc(sub) + '</span>' : '') +
          '<span class="q-go" aria-hidden="true">→</span></button></div>';
      }).join('') + '</div>' +
      (questions.length ? '' : '<p class="lr-empty">이 카테고리에서 읽을 수 있는 질문이 없습니다.</p>');
    liveMsg(html);
    state.liveSearch.category = catKey;
    state.liveSearch.questions = questions;
  }
  async function runLiveSearch(query) {
    state.liveSearch.query = query;
    state.liveSearch.category = null;
    state.liveSearch.categories = null;
    state.liveSearch.questions = null;
    state.liveSearch.loading = true;
    state.liveSearch.error = null;
    liveMsg('<p class="lr-status">GenRank.com에서 ‘' + Core.esc(query) + '’를 찾는 중…</p>');
    try {
      var data = await apiGet('categories?language=ko&q=' + encodeURIComponent(query) + '&limit=12');
      var cats = (data && data.categories) || [];
      cats.forEach(function (c) { if (c && c.key) rememberCategoryName(c.key, c.name_ko || c.name_en || c.key); });
      if (!cats.length) {
        liveMsg('<div class="lr-head"><h2>GenRank.com 검색</h2><span class="lr-status">‘' + Core.esc(query) + '’ · 결과 0건</span></div>' +
          '<p class="lr-empty">GenRank.com 인덱스에서 ‘' + Core.esc(query) + '’와 맞는 카테고리를 찾지 못했습니다. 다른 단어로 검색해 보세요. (예: 치과, 임플란트, 스토어, 은행)</p>' +
          '<div class="lr-actions"><button class="btn btn-ghost btn-sm" type="button" data-action="live-retry-search">같은 단어로 다시 검색</button><button class="btn btn-ghost btn-sm" type="button" data-live-clear>검색어 지우기</button></div>');
        return;
      }
      renderLiveCategories(cats, query);
      var sec = $('[data-demo-section]');
      if (sec && window.scrollY < 120) { try { liveBox().scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }
    } catch (err) {
      var info = errorStateInfo(err);
      state.liveSearch.error = info.message;
      liveMsg('<div class="lr-head"><h2>GenRank.com 검색</h2><span class="lr-status">‘' + Core.esc(query) + '’ · 실패</span></div>' +
        errorPanelHtml(err, { retryAction: 'live-retry-search', retryLabel: '다시 검색', extra: (state.connected ? '' : '<button class="btn btn-ghost btn-sm" type="button" data-action="open-connect">API 키 연결</button>') }));
    } finally {
      state.liveSearch.loading = false;
    }
  }
  async function loadLiveQuestions(catKey) {
    var cats = state.liveSearch.categories || [];
    var cat = cats.filter(function (c) { return c.key === catKey; })[0] || { name_ko: catKey };
    var nm = cat.name_ko || cat.name_en || catKey;
    liveMsg('<p class="lr-status">‘' + Core.esc(nm) + '’ 질문을 불러오는 중…</p>');
    try {
      var data = await apiGet('categories/' + encodeURIComponent(catKey) + '/questions?language=ko&limit=20');
      var qs = (data && data.questions) || [];
      if (!qs.length) {
        liveMsg('<div class="lr-head"><h2>' + Core.esc(nm) + '</h2><button class="btn btn-ghost btn-sm" type="button" data-live-back>← 카테고리로</button></div>' +
          '<p class="lr-empty">이 카테고리에는 지금 읽을 수 있는 질문이 없습니다. 다른 카테고리를 골라 보세요.</p>');
        return;
      }
      renderLiveQuestions(qs, nm, catKey);
    } catch (err) {
      liveMsg('<div class="lr-head"><h2>' + Core.esc(nm) + '</h2><button class="btn btn-ghost btn-sm" type="button" data-live-back>← 카테고리로</button></div>' +
        errorPanelHtml(err, { retryAction: 'live-retry-cat', retryAttrs: ' data-cat="' + Core.attr(catKey) + '"', retryLabel: '질문 목록 다시 불러오기' }));
    }
  }
  function restoreLiveSearchUI() {
    var ls = state.liveSearch;
    if (!ls.query) return;
    if (ls.questions && ls.category) {
      var cat = (ls.categories || []).filter(function (c) { return c.key === ls.category; })[0] || {};
      renderLiveQuestions(ls.questions, cat.name_ko || ls.category, ls.category);
    } else if (ls.categories) {
      renderLiveCategories(ls.categories, ls.query);
    }
  }

  // ── 실시간 보고서 ───────────────────────────────────────────────────────
  function getLiveCache(slug) { return storeGet(LS_LIVE + slug, null); }
  function setLiveCache(slug, obj) { return storeSet(LS_LIVE + slug, obj); }
  function getCachedBaseline() { return storeGet(LS_BASELINE, null); }
  async function loadLiveBaseline() {
    if (state.baseline) return state.baseline;
    var cached = getCachedBaseline();
    if (state.connected) {
      try {
        var src = await apiGet('sources?language=ko&limit=10');
        var nb = Core.normalizeSourcesResponse(src);
        if (nb) { state.baseline = nb; storeSet(LS_BASELINE, nb); return nb; }
      } catch (e) { /* 기준선은 실패해도 보고서는 표시 */ }
    }
    if (cached) { state.baseline = cached; return cached; }
    return null;
  }
  function updateReportMeta(report) {
    var m = report.metrics;
    var title = report.question.text + ' — 협찬 빼고 보세요';
    var desc = (m.verdict.line + ' ' + (m.verdict.sub || '')).trim().slice(0, 150) + ' · GenRank.com ' + (report.demo ? (report.weekLabel || '2026-52') + '주' : (report.weekStart || '') + ' 주') + ' 데이터 · 출처: GenRank.com';
    var canonical = isServer() ? location.origin + '/q/' + report.question.slug : (isHttp() ? location.origin + location.pathname + '#/q/' + report.question.slug : './index.html#/q/' + report.question.slug);
    setMeta({ title: title, desc: desc, url: canonical, canonical: canonical });
    // 질문별 동적 공유 이미지(/og/{slug}.svg)를 og:image·twitter:image에도 같은 절대 URL로 맞춘다
    if (isServer()) {
      var ogImg = location.origin + '/og/' + report.question.slug + '.svg';
      var oi = document.head.querySelector('meta[property="og:image"]'); if (oi) oi.setAttribute('content', ogImg);
      var ti = document.head.querySelector('meta[name="twitter:image"]'); if (ti) ti.setAttribute('content', ogImg);
      var oa = document.head.querySelector('meta[property="og:image:alt"]'); if (oa) oa.setAttribute('content', report.question.text + ' — 협찬 빼고 보세요 · AI 추천 인용 원문 실측');
      var ot = document.head.querySelector('meta[property="og:image:type"]'); if (ot) ot.setAttribute('content', 'image/svg+xml');
    }
  }
  function panelHtml(inner, opts) {
    opts = opts || {};
    return Core.renderTopbar({ connected: state.connected }) +
      '<main class="report"><nav class="crumbs" aria-label="위치"><a href="' + reportHref('') + '" data-link>협찬 빼고 보세요</a><span aria-hidden="true">/</span><span>' + Core.esc(opts.crumb || '질문') + '</span></nav>' +
      '<section class="panel">' + inner + '</section></main>' +
      Core.renderFooter({ week: 'GenRank.com 공개 데이터', methodology: '', questionUrl: opts.questionUrl || '', sourcesUrl: 'https://www.genrank.com/ko-kr/sources' });
  }
  // ── 인용 원문 구조 실측 ( /api/source-audit ) · 발행 키트 갱신 ─────────────
  function getAuditCache(slug) { return storeGet(LS_AUDIT + slug, null); }
  function setAuditCache(slug, obj) { try { return storeSet(LS_AUDIT + slug, obj); } catch (e) { return false; } }
  function auditKeyOf(report) { return report.question.slug + '|' + (report.source || '') + '|' + (report.weekStart || report.weekLabel || ''); }
  function auditObjFromResults(report, results, source, auditedAt) {
    return { status: 'ok', source: source || 'live', results: results, auditedAt: auditedAt || new Date().toISOString(), summary: Core.summarizeAudit(report, results, { auditedAt: auditedAt || new Date().toISOString() }), fetchedAt: Date.now() };
  }
  function demoAuditCovers(slug, targets) {
    var a = DEMO.audits && DEMO.audits[slug];
    if (!a || !Array.isArray(a.results)) return false;
    var have = {}; a.results.forEach(function (r) { if (r && r.url) have[r.url] = 1; });
    var hit = targets.filter(function (u) { return have[u]; }).length;
    return hit >= Math.min(3, targets.length) && hit >= Math.ceil(targets.length * 0.5);
  }
  // 이미 확인할 수 있는 실측 결과: 메모리 → 브라우저 캐시 → 체험 질문의 사전 실측 스냅샷
  function auditStateForReport(report, key) {
    if (state.audits[key]) return state.audits[key];
    var slug = report.question.slug;
    var targets = Core.auditTargets(report, 8);
    var c = getAuditCache(slug);
    if (c && c.results && c.urlKey === targets.join('|')) {
      return auditObjFromResults(report, c.results, c.source || 'live', c.auditedAt);
    }
    if (DEMO.audits && DEMO.audits[slug] && demoAuditCovers(slug, targets)) {
      return auditObjFromResults(report, DEMO.audits[slug].results, 'snapshot', DEMO.audits[slug].auditedAt);
    }
    return null;
  }
  function auditSummaryForSlug(slug, report) {
    var key = auditKeyOf(report);
    var a = state.audits[key];
    if (!a) {
      var targets = Core.auditTargets(report, 8);
      if (DEMO.audits && DEMO.audits[slug] && demoAuditCovers(slug, targets)) {
        a = auditObjFromResults(report, DEMO.audits[slug].results, 'snapshot', DEMO.audits[slug].auditedAt);
      }
    }
    return (a && a.status === 'ok') ? a.summary : null;
  }
  function currentAuditSummary() {
    if (!state.current) return null;
    var a = state.audits[state.currentAuditKey];
    return (a && a.status === 'ok') ? a.summary : null;
  }
  function applyAuditToDom() {
    var report = state.current;
    if (!report) return;
    var audit = state.audits[state.currentAuditKey] || null;
    $all('[data-audit-panel]').forEach(function (el) { el.outerHTML = Core.renderAuditPanel(report, audit); });
    $all('[data-kit-root]').forEach(function (el) { el.outerHTML = Core.renderPublishingKit(report, audit && audit.status === 'ok' ? audit.summary : null); });
    if ($all('[data-report-sponsor-top]').length) {
      report._sponsorAudit = (audit && audit.status === 'ok' && audit.results) ? audit : null;
      $all('[data-report-sponsor-top]').forEach(function (el) { el.outerHTML = Core.renderSponsorReportTop(report); });
      if ($('[data-filter-sponsored]')) applySponsoredFilter(true);
    }
    // 실측이 끝나면 발행 추적 패널의 빈틈 해소 대조도 최신 실측 결과로 다시 그린다
    if ($all('[data-track-panel]').length) {
      var pubEntry = getPublishedFor(report.question.slug);
      if (pubEntry) {
        var pe = publishedForReport(report, audit);
        var asum = (audit && audit.status === 'ok') ? audit.summary : null;
        $all('[data-track-panel]').forEach(function (el) { el.outerHTML = Core.renderTrackingPanel(report, { published: pe, auditSummary: asum }); });
      }
    }
  }
  async function runAudit(report, force) {
    if (!report) return;
    var key = auditKeyOf(report);
    if (!state.current || auditKeyOf(state.current) !== key) return;
    state.currentAuditKey = key;
    if (!state.serverAvailable || !isServer()) {
      state.audits[key] = { status: 'unavailable' };
      applyAuditToDom();
      return;
    }
    var targets = Core.auditTargets(report, 8);
    if (!targets.length) { state.audits[key] = { status: 'unavailable' }; applyAuditToDom(); return; }
    var cached = getAuditCache(report.question.slug);
    if (!force && cached && cached.results && cached.urlKey === targets.join('|')) {
      state.audits[key] = auditObjFromResults(report, cached.results, cached.source || 'live', cached.auditedAt);
      applyAuditToDom();
      return;
    }
    state.audits[key] = { status: 'loading' };
    applyAuditToDom();
    try {
      var res = await fetch('/api/source-audit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ urls: targets }) });
      var data = null; try { data = await res.json(); } catch (e) {}
      if (!res.ok || !data || !Array.isArray(data.results)) throw new Error((data && data.error) || ('원문 구조 실측 실패 (' + res.status + ')'));
      setAuditCache(report.question.slug, { urlKey: targets.join('|'), results: data.results, auditedAt: data.auditedAt, source: 'live', fetched_at: Date.now() });
      state.audits[key] = auditObjFromResults(report, data.results, 'live', data.auditedAt);
      toast('인용 원문 ' + data.results.length + '곳 구조 실측을 마쳤습니다 — 빈틈과 발행 키트를 갱신했습니다');
    } catch (err) {
      state.audits[key] = { status: 'error', error: (err && err.message) || '원문 구조 실측에 실패했습니다.' };
    }
    if (state.current && auditKeyOf(state.current) === key) applyAuditToDom();
  }
  function downloadText(filename, text, mime) {
    try {
      var blob = new Blob([text], { type: (mime || 'text/plain') + ';charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = filename; a.style.display = 'none';
      document.body.appendChild(a); a.click();
      setTimeout(function () { try { document.body.removeChild(a); URL.revokeObjectURL(url); } catch (e) {} }, 400);
      toast(filename + ' 파일을 내려받았습니다');
    } catch (e) {
      toast('파일을 만들지 못했습니다 — 미리 보기에서 복사해 주세요');
    }
  }
  function scrollToInitialAnchor() {
    var target = null;
    if (isServer()) target = (location.hash && location.hash.length > 1) ? location.hash : null;
    else if ((location.hash || '').indexOf('#kit') !== -1) target = '#kit';
    if (!target) return;
    try {
      var el = document.querySelector(target);
      if (el) setTimeout(function () { try { el.scrollIntoView(); } catch (e) {} }, 80);
    } catch (e) {}
  }
  function renderReportHtml(report, extraNote) {
    if (report._baseDemoNote == null) report._baseDemoNote = report.demoNote || '';
    report.demoNote = extraNote ? ((report._baseDemoNote ? report._baseDemoNote + ' ' : '') + extraNote) : report._baseDemoNote;
    state.current = report;
    var slug = report.question.slug;
    var akey = auditKeyOf(report);
    state.currentAuditKey = akey;
    var audit = auditStateForReport(report, akey);
    if (audit) state.audits[akey] = audit;
    app.innerHTML = Core.renderReport(report, {
      connected: state.connected,
      isSaved: isSavedSlug(slug),
      checked: getChecksFor(slug),
      diff: diffForReport(report),
      prevSnapshot: report.prevSnapshot || prevSnapshotSync(slug, report.weekStart),
      selfUrl: selfUrl(),
      published: publishedForReport(report, audit || null),
      today: Core.kstToday(),
      audit: audit || null
    });
    updateConnUI();
    updateChecklistCount();
    updateReportMeta(report);
    scrollToInitialAnchor();
    if (!audit) {
      if (state.serverAvailable && isServer()) runAudit(report, false);
      else { state.audits[akey] = { status: 'unavailable' }; applyAuditToDom(); }
    }
  }
  function slowHint(sel) {
    setTimeout(function () {
      var el = document.querySelector(sel);
      if (el) el.hidden = false;
    }, 10000);
  }
  async function renderLiveReportView(slug, opts) {
    opts = opts || {};
    var cached = getLiveCache(slug);
    if (cached && cached.raw) {
      try {
        var base0 = state.baseline || getCachedBaseline();
        var rep0 = Core.analyze(cached.raw, { source: 'live', baseline: base0 });
        rep0.prevSnapshot = prevSnapshotSync(slug, rep0.weekStart);
        renderReportHtml(rep0, '저장된 응답입니다 (측정 주 ' + (cached.week_start || rep0.weekStart || '') + ').');
        if (!rep0.prevSnapshot && state.connected) {
          ensurePrevSnapshot(slug, rep0.weekStart).then(function (snap) {
            if (snap && getRoute().name === 'report' && getRoute().slug === slug && state.current && state.current.question.slug === slug) {
              state.current.prevSnapshot = snap;
              renderReportHtml(state.current, '저장된 응답입니다 (측정 주 ' + (cached.week_start || rep0.weekStart || '') + ').');
            }
          });
        }
        if (cached.raw.question && !(cached.raw.question.categoryNames && cached.raw.question.categoryNames.length)) {
          resolveCategoryNames(cached.raw).then(function (ch) {
            if (ch && getRoute().name === 'report' && getRoute().slug === slug) {
              var repN = Core.analyze(cached.raw, { source: 'live', baseline: state.baseline || getCachedBaseline() });
              repN.prevSnapshot = (state.current && state.current.prevSnapshot) || prevSnapshotSync(slug, repN.weekStart);
              renderReportHtml(repN, '저장된 응답입니다 (측정 주 ' + (cached.week_start || repN.weekStart || '') + ').');
            }
          });
        }
        if (!state.connected) return;
        var age = Date.now() - (cached.fetched_at || 0);
        if (age < FRESH_RAW_MS) return; // 방금 불러온 응답이면 다시 호출하지 않음(한도 절약)
        // 최신 응답 백그라운드 갱신
        fetchLiveReport(slug, { background: true });
        return;
      } catch (e) { /* 캐시가 깨졌으면 새로 받는다 */ }
    }
    if (!state.connected) {
      setMeta({ title: '체험 모드에 없는 질문 — 협찬 빼고 보세요', desc: DEFAULT_DESC });
      app.innerHTML = panelHtml(
        '<h1>체험 모드에 없는 질문입니다</h1>' +
        '<p>지금은 2026-52주 공개 에디션 스냅샷 3개 질문만 체험할 수 있습니다. GenRank API 키를 연결하면 GenRank.com의 전체 질문(2026-52주 기준 6,549개)을 검색해 실응답으로 분석합니다.</p>' +
        '<p class="muted">질문 슬러그: <code>' + Core.esc(slug) + '</code></p>' +
        '<div class="panel-actions">' +
          '<button class="btn btn-primary" type="button" data-action="open-connect">GenRank API 키 연결</button>' +
          '<a class="btn btn-ghost" href="' + reportHref('') + '" data-link>체험 질문 보기</a>' +
          '<a class="btn btn-ghost" href="https://www.genrank.com/ko-kr/q/' + encodeURIComponent(slug) + '" target="_blank" rel="noopener noreferrer">GenRank.com 질문 페이지 ↗</a>' +
        '</div>', { crumb: slug, questionUrl: 'https://www.genrank.com/ko-kr/q/' + slug }
      );
      return;
    }
    app.innerHTML = panelHtml('<p class="loading-line">GenRank.com API에서 질문 결과를 불러오는 중…</p><p class="muted">질문 슬러그: <code>' + Core.esc(slug) + '</code></p>' +
      '<p class="loading-slow" data-slow-hint hidden>10초 넘게 걸리고 있습니다. Render 무료 서버가 절전에서 깨는 중이면 첫 요청이 최대 50초 걸릴 수 있습니다. 이 화면은 그대로 두면 응답이 오는 대로 보고서를 그립니다.</p>', { crumb: slug });
    slowHint('[data-slow-hint]');
    await fetchLiveReport(slug, {});
  }
  async function fetchLiveReport(slug, opts) {
    opts = opts || {};
    try {
      var baseline = await loadLiveBaseline();
      var raw = await apiGet('questions/' + encodeURIComponent(slug) + '/results?language=ko', { refresh: !!opts.force });
      if (!raw || !raw.question) throw Object.assign(new Error('질문 결과가 비어 있습니다.'), { code: 'EMPTY' });
      await resolveCategoryNames(raw);
      var ws = raw.week_start || (raw.meta && raw.meta.week_start) || raw.question.week_start || null;
      setLiveCache(slug, { week_start: ws, fetched_at: Date.now(), raw: raw });
      var report = Core.analyze(raw, { source: 'live', baseline: baseline });
      report.prevSnapshot = await ensurePrevSnapshot(slug, report.weekStart);
      if (getRoute().name !== 'report' || getRoute().slug !== slug) return; // 다른 화면으로 이동함
      renderReportHtml(report, opts.background ? '최신 응답으로 갱신했습니다.' : '');
      if (opts.background) toast('최신 응답으로 갱신했습니다');
    } catch (err) {
      if (getRoute().name !== 'report' || getRoute().slug !== slug) return;
      var cached = getLiveCache(slug);
      if (cached && cached.raw) {
        var base = state.baseline || getCachedBaseline();
        var rep = Core.analyze(cached.raw, { source: 'live', baseline: base });
        renderReportHtml(rep, '최신 응답을 불러오지 못했습니다(' + errMessage(err) + '). 저장된 응답을 표시합니다.');
        return;
      }
      setMeta({ title: '질문을 불러오지 못했습니다 — 협찬 빼고 보세요', desc: DEFAULT_DESC });
      app.innerHTML = panelHtml(
        '<h1>질문을 불러오지 못했습니다</h1>' +
        errorPanelHtml(err, { retryAction: 'retry-report', retryAttrs: ' data-slug="' + Core.attr(slug) + '"' }) +
        '<p class="muted">질문 슬러그: <code>' + Core.esc(slug) + '</code> · <a href="https://www.genrank.com/ko-kr/q/' + Core.attr(slug) + '" target="_blank" rel="noopener noreferrer">GenRank.com 질문 페이지 ↗</a></p>' +
        '<div class="panel-actions">' +
          '<button class="btn btn-ghost" type="button" data-action="open-connect">API 연결 상태</button>' +
          '<a class="btn btn-ghost" href="' + reportHref('') + '" data-link>체험 질문 보기</a>' +
        '</div>', { crumb: slug, questionUrl: 'https://www.genrank.com/ko-kr/q/' + slug }
      );
    }
  }

  // ── 라우트 렌더 ─────────────────────────────────────────────────────────
  function renderRoute() {
    var route = getRoute();
    window.scrollTo(0, 0);
    if (route.name === 'report' && route.slug) {
      // API에 연결된 상태라면 같은 질문도 GenRank API 실응답으로 분석한다(주간 갱신 반영).
      if (!state.connected && DEMO.questions[route.slug]) {
        var report = Core.analyze(DEMO.questions[route.slug], { source: 'demo', baseline: DEMO.baseline });
        renderReportHtml(report, '');
        return;
      }
      renderLiveReportView(route.slug, {});
      return;
    }
    renderLandingView();
  }

  // ── 링크 검증 ───────────────────────────────────────────────────────────
  async function runLinkCheck(btn) {
    var report = state.current;
    var container = document.querySelector('[data-linkcheck-result]');
    if (!report || !container) return;
    if (!state.serverAvailable) {
      container.innerHTML = '<p class="lc-msg is-error">링크 검증은 로컬 서버(node server.js)로 실행할 때만 동작합니다. 파일로 열었거나 정적 호스팅만 사용 중이면 서버 모드에서 확인해 주세요.</p>';
      return;
    }
    var list = [], seen = {};
    report.responses.forEach(function (r) {
      r.citations.forEach(function (c) {
        if (c.url && !seen[c.url] && list.length < 12) { seen[c.url] = 1; list.push({ url: c.url, domain: c.domain, title: c.title }); }
      });
    });
    if (!list.length) { container.innerHTML = '<p class="lc-msg">검증할 인용 링크가 없습니다.</p>'; return; }
    var origText = btn.textContent;
    btn.disabled = true; btn.textContent = '확인 중… (최대 20초)';
    container.innerHTML = '<p class="lc-msg">' + list.length + '곳에 연결을 시도하는 중입니다…</p>';
    try {
      var res = await fetch('/api/linkcheck', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ urls: list.map(function (x) { return x.url; }) }) });
      var data = null; try { data = await res.json(); } catch (e) {}
      if (!res.ok || !data || !Array.isArray(data.results)) throw new Error((data && data.error) || ('링크 검증 실패 (' + res.status + ')'));
      var byUrl = {}; data.results.forEach(function (r) { byUrl[r.url] = r; });
      var counts = { ok: 0, refuse: 0, missing: 0, fail: 0 };
      var rows = list.map(function (item) {
        var r = byUrl[item.url] || { url: item.url, ok: false, status: 0, error: '결과 없음' };
        var st = classifyLc(r);
        counts[st.key]++;
        var recTitle = item.title || '';
        var match = 'unknown';
        var matchLabel = '기록 제목 없음';
        if (recTitle && r.title) {
          match = Core.titleSimilar(recTitle, r.title);
          matchLabel = match === 'same' ? '제목 같음' : (match === 'diff' ? '제목 다름' : '제목 확인 불가');
        } else if (recTitle && !r.title && r.ok) { matchLabel = '페이지 제목 없음'; }
        var shownTitle = r.title ? r.title : (r.error ? r.error : (r.ok ? '(페이지 제목 없음)' : ''));
        return '<li class="lc-row ' + st.cls + '">' +
          '<span><span class="lc-badge">' + st.label + '</span><span class="lc-code">' + (r.status ? r.status : '—') + '</span></span>' +
          '<a class="lc-dom" href="' + Core.attr(Core.safeUrl(item.url) || '#') + '" target="_blank" rel="noopener noreferrer" title="' + Core.attr(item.url) + '">' + Core.esc(item.domain) + ' ↗</a>' +
          '<span class="lc-title" title="' + Core.attr(shownTitle) + '">' + Core.esc(shownTitle) + '</span>' +
          '<span class="lc-match is-' + match + '">' + Core.esc(matchLabel) + '</span>' +
        '</li>';
      }).join('');
      var parts = [];
      if (counts.ok) parts.push(counts.ok + '곳 열림');
      if (counts.refuse) parts.push(counts.refuse + '곳 접근 거부');
      if (counts.missing) parts.push(counts.missing + '곳 없음');
      if (counts.fail) parts.push(counts.fail + '곳 응답 없음');
      container.innerHTML = '<p class="lc-summary">' + list.length + '곳 확인 · ' + parts.join(' · ') + ' — 제목은 지금 페이지의 실제 제목과 GenRank 기록을 대조했습니다.</p><ul class="lc-list">' + rows + '</ul>';
    } catch (err) {
      container.innerHTML = '<p class="lc-msg is-error">' + Core.esc(err.message || '링크 검증에 실패했습니다.') + '</p>' +
        '<div class="lr-actions"><button class="btn btn-ghost btn-sm" type="button" data-action="linkcheck">다시 시도</button></div>';
    } finally {
      btn.disabled = false; btn.textContent = origText;
    }
  }
  function classifyLc(r) {
    var s = Number(r.status) || 0;
    if (s >= 200 && s < 400) return { key: 'ok', cls: 'lc-ok', label: '열림' };
    if (s === 401 || s === 403 || s === 429 || s === 999) return { key: 'refuse', cls: 'lc-refuse', label: '거부' };
    if (s === 404 || s === 410) return { key: 'missing', cls: 'lc-missing', label: '없음' };
    if (s >= 500) return { key: 'fail', cls: 'lc-fail', label: '서버 오류' };
    if (s >= 300 && s < 400) return { key: 'ok', cls: 'lc-ok', label: '열림' };
    return { key: 'fail', cls: 'lc-fail', label: '응답 없음' };
  }

  // ── 이벤트 ───────────────────────────────────────────────────────────────
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!(t instanceof Element)) return;

    var link = t.closest('a[data-link]');
    if (link && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)) {
      var href = link.getAttribute('href') || '';
      if (href.indexOf('/q/') === 0 || href === '/' || href.indexOf('#/q/') === 0) {
        e.preventDefault();
        navigate(href === '/' ? '/' : href.replace(/^#/, ''));
        return;
      }
    }

    var act = t.closest('[data-action]');
    if (act) {
      var action = act.getAttribute('data-action');
      if (action === 'open-connect') { openConnect(); return; }
      if (action === 'close-connect') { closeConnect(); return; }
      if (action === 'disconnect-key') { disconnectKey(); return; }
      if (action === 'bookmark') { toggleSaved(); return; }
      if (action === 'copy-link') {
        var url = isServer() ? location.href : (location.href.split('#')[0] + '#/q/' + (state.current ? state.current.question.slug : ''));
        copyText(url, '질문 링크를 복사했습니다');
        return;
      }
      if (action === 'copy-summary') {
        if (state.current) copyText(Core.summaryText(state.current), '분석 요약을 복사했습니다');
        return;
      }
      if (action === 'copy-brief') {
        if (state.current) copyText(Core.briefMarkdown(state.current, { url: selfUrl() }), 'Markdown 브리프를 복사했습니다 — 슬랙·노션·보고서에 붙여 넣으세요');
        return;
      }
      if (action === 'copy-brief-slack') {
        if (state.current) copyText(Core.briefSlack(state.current, { url: selfUrl() }), 'Slack 형식 브리프를 복사했습니다');
        return;
      }
      if (action === 'copy-action-brief') {
        if (state.current) copyText(Core.actionBriefMarkdown(state.current, { url: selfUrl() }), '실무 액션 브리프를 복사했습니다 — 슬랙·보고서에 붙여 넣으세요');
        return;
      }
      if (action === 'copy-action-brief-slack') {
        if (state.current) copyText(Core.actionBriefSlack(state.current, { url: selfUrl() }), 'Slack 형식 실무 액션 브리프를 복사했습니다');
        return;
      }
      if (action === 'copy-kit' || action === 'download-kit') {
        if (!state.current) return;
        var kind = act.getAttribute('data-kit') || 'faq';
        var kit = Core.buildPublishingKit(state.current, currentAuditSummary());
        var part = kit[kind];
        if (!part) return;
        if (action === 'copy-kit') {
          if (kind === 'faq') copyText(part.snippet, 'FAQPage JSON-LD(<script> 블록)를 복사했습니다 — 공식 페이지 <head>에 붙여 넣으세요');
          else if (kind === 'facts') copyText(part.markdown, '팩트시트 Markdown을 복사했습니다');
          else if (kind === 'html') copyText(part.block, '게시용 HTML 블록을 복사했습니다 — 공식 페이지 본문에 붙여 넣으세요');
          else copyText(part.markdown, '편집자 체크리스트 Markdown을 복사했습니다');
        } else {
          if (kind === 'faq') downloadText(part.filename, part.json, 'application/ld+json');
          else if (kind === 'html') downloadText(part.filename, part.block, 'text/html');
          else downloadText(part.filename, part.markdown, 'text/markdown');
        }
        return;
      }
      if (action === 'rerun-audit') { if (state.current) runAudit(state.current, true); return; }
      if (action === 'copy-clean-links') {
        var cslug = act.getAttribute('data-slug') || (state.current ? state.current.question.slug : '');
        if (state.current && state.current.question.slug === cslug) {
          var ca = state.audits[state.currentAuditKey];
          if (ca && ca.status === 'ok' && ca.results) {
            var csum = Core.summarizeSponsor(state.current, ca.results, { currentYear: 2026 });
            copyText(Core.cleanLinksText(state.current.question, csum), '광고·협찬 표기 없는 원문 링크만 묶어 복사했습니다');
            return;
          }
        }
        var panel = cslug ? document.querySelector('[data-q-panel][data-slug="' + cslug + '"]') : document.querySelector('[data-q-panel]');
        if (!panel) return;
        var a2 = CA2(panel);
        if (a2.length) {
          var qtitle = panel.getAttribute('data-q-title') || '';
          var qurl = panel.getAttribute('data-genrank-url') || '';
          var lines = ['[협찬 빼고 보세요] ' + qtitle + ' — 광고·협찬 표기를 걷어낸 원문 링크'];
          lines.push(qurl + ' · 실측 ' + Core.kstToday());
          a2.forEach(function (li, i) {
            var t = li.querySelector('a.src-title');
            lines.push((i + 1) + '. ' + (t ? t.textContent.trim() : '') + ' — ' + (t ? t.getAttribute('href') : ''));
          });
          copyText(lines.join('\n'), '광고·협찬 표기 없는 원문 링크만 묶어 복사했습니다');
          return;
        }
        return;
      }
      if (action === 'download-recheck-ics') {
        var islug = act.getAttribute('data-slug') || (state.current ? state.current.question.slug : '');
        var iq = null, iws = '2026-12-20';
        if (state.current && state.current.question.slug === islug) { iq = state.current.question; iws = state.current.weekStart || iws; }
        else if (DEMO.questions[islug]) { iq = DEMO.questions[islug].question; iws = iq.week_start || iws; }
        var ics = Core.buildRecheckIcs(iq || { slug: islug, text: islug, url: 'https://www.genrank.com/ko-kr/q/' + islug }, { weekStart: iws });
        downloadText('citation-lens-recheck-' + (islug || 'question') + '.ics', ics, 'text/calendar');
        return;
      }
      if (action === 'save-row') { saveFromRow(act.getAttribute('data-slug') || ''); return; }
      if (action === 'mark-published') {
        var pslug = act.getAttribute('data-slug') || '';
        var pinp = document.querySelector('[data-pub-domain-input][data-slug="' + pslug + '"]');
        markPublished(pslug, pinp ? pinp.value : '');
        return;
      }
      if (action === 'download-ics') { downloadIcs(act.getAttribute('data-slug') || ''); return; }
      if (action === 'remove-published') { removePublished(act.getAttribute('data-slug') || ''); return; }
      if (action === 'check-new-week') { checkNewWeek(act); return; }
      if (action === 'refresh-snapshot') { refreshSnapshot(); return; }
      if (action === 'retry-featured') { loadFeaturedLive(true); return; }
      if (action === 'live-retry-search') { if (state.liveSearch.query) runLiveSearch(state.liveSearch.query); return; }
      if (action === 'live-retry-cat') { loadLiveQuestions(act.getAttribute('data-cat') || ''); return; }
      if (action === 'reset-checks') {
        if (state.current) {
          setChecksFor(state.current.question.slug, {});
          $all('.ck-item').forEach(function (li) { li.classList.remove('is-done'); var cb = li.querySelector('input[data-check]'); if (cb) cb.checked = false; });
          updateChecklistCount(); toast('체크를 초기화했습니다');
        }
        return;
      }
      if (action === 'linkcheck') { runLinkCheck(act); return; }
      if (action === 'retry-report') { renderLiveReportView(act.getAttribute('data-slug') || '', {}); return; }
    }

    var catBtn = t.closest('[data-live-cat]');
    if (catBtn) { loadLiveQuestions(catBtn.getAttribute('data-live-cat')); return; }
    var backBtn = t.closest('[data-live-back]');
    if (backBtn) { var cats = state.liveSearch.categories || []; renderLiveCategories(cats, state.liveSearch.query || ''); return; }
    var qBtn = t.closest('[data-live-slug]');
    if (qBtn) { navigate('/q/' + qBtn.getAttribute('data-live-slug')); return; }
    var clearBtn = t.closest('[data-live-clear]');
    if (clearBtn) {
      state.lastSearchQuery = '';
      state.liveSearch.query = '';
      var box = liveBox(); if (box) { box.hidden = true; box.innerHTML = ''; }
      var qi = document.getElementById('q'); if (qi) { qi.value = ''; qi.focus(); }
      filterDemoRows('');
      return;
    }
    var chips = t.closest('[data-quick-q]');
    if (chips) {
      var qq = chips.getAttribute('data-quick-q') || '';
      var inp = document.getElementById('q');
      if (inp) inp.value = qq;
      state.lastSearchQuery = qq;
      if (state.connected && qq) { runLiveSearch(qq); return; }
      var vis = filterDemoRows(qq);
      if (vis === 0) toast('체험 질문에서 찾지 못했습니다. API를 연결하면 전체 질문을 검색합니다');
      var sec = $('[data-demo-section]');
      if (sec) { try { sec.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }
      return;
    }

    if (dialog && e.target === dialog) { dialog.close(); }
  });

  document.addEventListener('change', function (e) {
    var cb = e.target;
    if (cb && cb.matches && cb.matches('[data-question-select]')) {
      var qslug = cb.value || '';
      if (qslug) navigate('/q/' + qslug);
      return;
    }
    if (cb && cb.matches && cb.matches('[data-filter-sponsored]')) {
      applySponsoredFilter(!!cb.checked);
      return;
    }
    if (cb && cb.matches && cb.matches('input[data-pub-domain-input]')) {
      setPublishedDomain(cb.getAttribute('data-slug') || '', cb.value);
      return;
    }
    if (cb && cb.matches && cb.matches('input[data-check]') && state.current) {
      var item = cb.closest('.ck-item');
      if (item) item.classList.toggle('is-done', cb.checked);
      var slug = state.current.question.slug;
      var cur = getChecksFor(slug);
      cur[cb.getAttribute('data-check')] = cb.checked;
      setChecksFor(slug, cur);
      updateChecklistCount();
    }
  });

  document.addEventListener('submit', function (e) {
    var form = e.target;
    if (form && form.id === 'connect-form') { submitConnect(e); return; }
    if (form && form.matches && form.matches('form[data-form="qselect"]')) {
      e.preventDefault();
      var sel = form.querySelector('[data-question-select]');
      if (sel && sel.value) navigate('/q/' + sel.value);
      return;
    }
    if (form && form.matches && form.matches('form[data-form="search"]')) {
      e.preventDefault();
      var input = form.querySelector('input[name="q"]');
      var q = (input && input.value || '').trim();
      state.lastSearchQuery = q;
      if (state.connected && q) { runLiveSearch(q); return; }
      var visible = filterDemoRows(q);
      if (q && visible === 1) {
        var row = $all('[data-q-panel]:not([hidden]), [data-demo-row]:not([hidden])')[0];
        var a = row && (row.getAttribute('data-slug') ? row : row.querySelector('a[data-slug]'));
        var s2 = a && (a.getAttribute('data-slug') || (a.getAttribute('href') || '').replace('/q/', ''));
        if (s2) navigate('/q/' + s2);
      } else if (visible === 0 && q && !state.connected) {
        toast('체험 질문에서 찾지 못했습니다. API를 연결하면 전체 질문을 검색합니다');
      }
      return;
    }
  });

  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t && t.id === 'q') {
      state.lastSearchQuery = t.value;
      filterDemoRows(t.value);
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && dialog && dialog.open) { dialog.close(); }
  });

  // ── 시작 ────────────────────────────────────────────────────────────────
  async function boot() {
    if (!Core || !DEMO) { app.innerHTML = '<p style="padding:24px">필요한 스크립트를 불러오지 못했습니다.</p>'; return; }
    await initServer();
    renderRoute();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  // 테스트·디버그용 (읽기 전용)
  window.CitationLens = {
    getState: function () { return { serverAvailable: state.serverAvailable, connected: state.connected, keySource: state.keySource, limits: state.limits, currentSlug: state.current && state.current.question.slug, source: state.current && state.current.source, featured: state.featured ? { status: state.featured.status, count: state.featured.items ? state.featured.items.length : 0, weekStart: state.featured.weekStart || null, error: state.featured.error || null } : null, liveSearch: { query: state.liveSearch.query, error: state.liveSearch.error || null }, errors: window.__lensErrors.slice() }; },
    getCurrentReport: function () { return state.current; },
    getAudit: function () { var a = state.current ? state.audits[state.currentAuditKey] : null; return a ? { status: a.status, source: a.source || null, error: a.error || null, summary: a.status === 'ok' ? { total: a.summary.total, ok: a.summary.ok, failed: a.summary.failed, withFaq: a.summary.withFaq, withTable: a.summary.withTable, withCanonical: a.summary.withCanonical, opportunities: a.summary.opportunities.map(function (o) { return o.id; }) } : null } : null; },
    getSaved: function () { return enrichedSaved(); },
    getPublished: function () { return enrichedPublished(); },
    navigate: navigate
  };
})();
