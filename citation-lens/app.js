/* 안 덮이는 거실 — 브라우저 판정 계산 (server.js · lib/kea_area_matcher.js 와 같은 식) · v3.0 */
(function () {
  'use strict';
  // 오류 패널의 [다시 시도] 버튼 — page-data 가 없어도 동작해야 한다(/states·오류 페이지)
  var retryBtns = document.querySelectorAll('[data-retry]');
  for (var r = 0; r < retryBtns.length; r++) {
    retryBtns[r].addEventListener('click', function () { location.reload(); });
  }
  var el = document.getElementById('page-data');
  if (!el) return;
  var D = JSON.parse(el.textContent);
  var $ = function (id) { return document.getElementById(id); };
  var slider = $('pyeongSlider');
  var PYEONG_M2 = 3.305785;
  var FIT_MAX = 1.8;
  var ROOM = { x: 22, y: 19, w: 96, h: 72 };

  function f1(v) { return (Math.round(Number(v) * 10) / 10).toFixed(1); }
  function f2(v) { return (Math.round(Number(v) * 100) / 100).toFixed(2); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  function verdictFor(areaM2, pyeong) {
    var area = Number(areaM2), p = Number(pyeong);
    var roomArea = p * PYEONG_M2;
    var ratio = area / roomArea;
    var state = ratio < 1.0 ? 'under' : (ratio <= FIT_MAX ? 'fit' : 'over');
    return {
      ratio: ratio, roomArea: roomArea,
      state: state, stateKo: state === 'under' ? '안 덮임' : (state === 'fit' ? '적정' : '과잉'),
      uncoveredM2: state === 'under' ? Math.round((roomArea - area) * 10) / 10 : null,
      uncoveredPyeong: state === 'under' ? Math.round((p - area / PYEONG_M2) * 10) / 10 : null,
      surplusM2: state === 'under' ? null : Math.round((area - roomArea) * 10) / 10,
      surplusPyeong: state === 'under' ? null : Math.round((area / PYEONG_M2 - p) * 10) / 10
    };
  }

  function figureText(v) {
    if (v.state === 'under') return '안 덮이는 바닥 ' + f1(v.uncoveredM2) + 'm²(' + f1(v.uncoveredPyeong) + '평)';
    if (v.state === 'fit') return '전체 덮임 · 여유 +' + f1(v.surplusM2) + 'm²';
    return f2(v.ratio) + '배 과잉 (+' + f1(v.surplusM2) + 'm²)';
  }
  function rowText(v) {
    if (v.state === 'under') return '안 덮임 ' + f1(v.uncoveredM2) + 'm²(' + f1(v.uncoveredPyeong) + '평)';
    if (v.state === 'fit') return '적정 · 여유 +' + f1(v.surplusM2) + 'm²';
    return f2(v.ratio) + '배 과잉 (+' + f1(v.surplusM2) + 'm²)';
  }

  function suffix() {
    return D.cross.questionCount + '개 질문 상위 20위 매칭 ' + D.cross.distinctCount + '개 모델 중 1등급은 ' + D.cross.grade1Count + '개';
  }

  function buildH1(p, v) {
    var room = f1(v.roomArea);
    var name = D.judge.displayName;
    var aiLabel = D.judge.pos === 1 ? 'AI 1위' : 'AI 추천';
    var area = f1(D.judge.areaM2);
    if (v.state === 'over') return p + '평(' + room + 'm²) 거실에 ' + aiLabel + " '" + name + "'(공시 " + area + 'm²)는 ' + f2(v.ratio) + '배 과잉 — ' + suffix();
    if (v.state === 'fit') return p + '평(' + room + 'm²) 거실에 ' + aiLabel + " '" + name + "'(공시 " + area + 'm²)는 전체 덮임 · 여유 +' + f1(v.surplusM2) + 'm² — ' + suffix();
    var next = nextCoverFor(v.roomArea);
    if (next) {
      var coverPhrase = D.judge.pos === 1 ? '덮이는 1위는' : '덮이는 최저 순위는';
      return p + '평(' + room + 'm²) 거실에 ' + aiLabel + " '" + name + "'(공시 " + area + 'm²)는 ' + f1(v.uncoveredM2) + 'm²가 안 덮임 — ' + coverPhrase + ' ' + next.pos + "위 '" + next.displayName + "'(" + f1(next.areaM2) + 'm²)';
    }
    var maxRow = D.matched.slice().sort(function (a, b) { return b.areaM2 - a.areaM2; })[0];
    var gap = Math.round((v.roomArea - maxRow.areaM2) * 10) / 10;
    return p + '평(' + room + 'm²) 거실엔 AI 추천 매칭 ' + D.matched.length + "개 모델 전부 미달 — 공시 최대 '" + maxRow.displayName + "'(" + f1(maxRow.areaM2) + 'm²)도 ' + f1(gap) + 'm²가 안 덮임';
  }

  function nextCoverFor(roomArea) {
    for (var i = 0; i < D.matched.length; i++) {
      if (D.matched[i].areaM2 >= roomArea) return D.matched[i];
    }
    return null;
  }

  function fitAltFor(v) {
    var best = null;
    for (var i = 0; i < (D.crossDistinct || []).length; i++) {
      var d = D.crossDistinct[i];
      if (d.areaM2 >= v.roomArea && d.areaM2 <= v.roomArea * FIT_MAX) { best = d; break; }
    }
    return best;
  }

  function nextText(p, v) {
    if (v.state === 'under') {
      var next = nextCoverFor(v.roomArea);
      if (next) return '덮는 다음 순위: ' + next.pos + '위 ' + next.displayName + ' (' + f1(next.areaM2) + 'm² · ' + f2(next.areaM2 / (p * PYEONG_M2)) + '배)';
      var maxRow = D.matched.slice().sort(function (a, b) { return b.areaM2 - a.areaM2; })[0];
      return 'AI 추천 매칭 ' + D.matched.length + '개 모델 전부 미달 — 공시 최대 ' + maxRow.displayName + ' ' + f1(maxRow.areaM2) + 'm²';
    }
    if (v.state === 'over') {
      var a = fitAltFor(v);
      if (a) return '이 평수에 맞는 공시 모델: ' + a.qLabel + ' 질문 ' + a.pos + '위 ' + a.displayName + ' ' + f1(a.areaM2) + 'm²(' + f2(a.areaM2 / (p * PYEONG_M2)) + '배) — <a href="/q/' + encodeURIComponent(a.qSlug) + '?p=' + p + '">' + a.qLabel + ' 질문 보기</a>';
      return '이 평수에 맞는 공시 모델이 AI 상위 20위 매칭 ' + D.cross.distinctCount + '개 모델에 없습니다';
    }
    return '전체 덮임 — 공시 ' + f1(D.judge.areaM2) + 'm²가 ' + p + '평 ' + f1(v.roomArea) + 'm²를 덮습니다';
  }

  function geom(v) {
    if (v.state === 'under') {
      var s = Math.sqrt(v.ratio);
      var cw = Math.round(ROOM.w * s * 10) / 10, ch = Math.round(ROOM.h * s * 10) / 10;
      var x1 = Math.round((ROOM.x + cw) * 10) / 10, x2 = ROOM.x + ROOM.w;
      return { cover: { x: ROOM.x, y: ROOM.y, w: cw, h: ch }, over: false, hatch: 1,
        dim: { x1: x1, x2: x2, y: ROOM.y + ROOM.h + 5, tick: 4, labelX: Math.round(((x1 + x2) / 2) * 10) / 10, labelY: ROOM.y + ROOM.h + 14 } };
    }
    if (v.state === 'fit') return { cover: { x: ROOM.x, y: ROOM.y, w: ROOM.w, h: ROOM.h }, over: false, hatch: 0, dim: null };
    var e = Math.min((v.ratio - 1) * 0.35 + 0.18, 0.45);
    var cw2 = Math.round(ROOM.w * (1 + e) * 10) / 10, ch2 = Math.round(ROOM.h * (1 + e) * 10) / 10;
    var cx = ROOM.x + ROOM.w / 2, cy = ROOM.y + ROOM.h / 2;
    // 과잉 커버 외곽선이 SVG 좌·상단 경계에서 잘리지 않도록 x·y 를 2px 이상으로 클램핑
    return { cover: { x: Math.max(2, Math.round((cx - cw2 / 2) * 10) / 10), y: Math.max(2, Math.round((cy - ch2 / 2) * 10) / 10), w: cw2, h: ch2 }, over: true, hatch: 0, dim: null };
  }

  function setText(id, txt) { var e = $(id); if (e) e.textContent = txt; }
  function setAttr(id, name, val) { var e = $(id); if (e) e.setAttribute(name, val); }

  // ── localStorage ttg.pyeong — URL ?p= 있으면 저장, 무파라미터 기본 진입은 SSR 12평 유지 ──
  var LS_KEY = 'ttg.pyeong';
  function readSaved() { try { var v = parseInt(localStorage.getItem(LS_KEY) || '', 10); return isFinite(v) && v >= 5 && v <= 40 ? v : 0; } catch (e) { return 0; } }
  function writeSaved(v) { try { if (v >= 5 && v <= 40) localStorage.setItem(LS_KEY, String(v)); } catch (e) { /* 사용 불가 */ } }
  var urlP = null;
  try { urlP = new URLSearchParams(location.search).get('p'); } catch (e) { urlP = null; }
  if (urlP != null && isFinite(parseInt(urlP, 10))) { writeSaved(parseInt(urlP, 10)); }
  var saved = readSaved();

  function updateResumeSlot(p) {
    var slot = $('resumeSlot');
    if (!slot) return;
    var curP = parseInt(slider ? slider.value : D.pyeong, 10);
    if (saved && saved !== curP) {
      slot.innerHTML = ' · <a id="resumeLink" href="?p=' + saved + '">저장한 내 평수 ' + saved + '평으로 판정 보기</a>';
    } else {
      slot.innerHTML = '';
    }
    var ss = $('savedState');
    if (ss) {
      if (urlP != null || D.pyeong !== 12 || saved) ss.setAttribute('data-saved', String(saved || curP));
    }
  }

  function updateNavLinks(p) {
    var links = document.querySelectorAll('.qnav a.qnav-link, .presets-line a[href^="/q/"], .v-next a[href^="/q/"]');
    for (var i = 0; i < links.length; i++) {
      var href = links[i].getAttribute('href') || '';
      if (links[i].hasAttribute('data-preset')) continue;
      if (href.indexOf('/q/') !== 0) continue;
      var base = href.split('?')[0];
      links[i].setAttribute('href', base + '?p=' + p);
    }
    var rv = $('revisitCmp');
    if (rv && D.prevWeek) {
      var prevCover = 0;
      for (var j = 0; j < (D.prevMatchedAreas || []).length; j++) if (D.prevMatchedAreas[j] >= p * PYEONG_M2) prevCover++;
      var curCover = 0;
      for (var k = 0; k < D.matched.length; k++) if (D.matched[k].areaM2 >= p * PYEONG_M2) curCover++;
      var same = D.topSame ? '유지' : '변동';
      var top = D.prevTopPos != null ? ' (전주 ' + D.prevTopPos + '위)' : '';
      rv.innerHTML = '지난주(' + D.prevWeek + ') 대비 ' + p + '평 커버 가능 모델 ' + prevCover + '→' + curCover + '개 · 1위 ' + same + top + ' · <a href="/q/' + encodeURIComponent(D.slug) + '?week=' + encodeURIComponent(D.prevWeek) + '&p=' + p + '">지난주 ' + D.prevWeek + ' 판 보기</a>';
    }
  }

  function render() {
    var p = parseInt(slider ? slider.value : D.pyeong, 10);
    if (!isFinite(p)) p = D.pyeong;
    var v = verdictFor(D.judge.areaM2, p);

    setText('pyeongNow', p + '평');
    setText('roomArea', f1(v.roomArea) + 'm²');
    setAttr('pyeongSlider', 'aria-valuenow', String(p));
    setAttr('pyeongSlider', 'aria-valuetext', p + '평 ' + f1(v.roomArea) + '제곱미터');

    var h1 = $('h1'); if (h1) h1.textContent = buildH1(p, v);
    var vd = $('verdict'); if (vd) vd.setAttribute('data-state', v.state);
    var fig = $('verdictFigure'); if (fig) { fig.setAttribute('data-state', v.state); fig.textContent = figureText(v); }
    setText('verdictFormula', '공시 표준사용면적 기준 · 공시 ' + f1(D.judge.areaM2) + 'm² ÷ ' + p + '평(' + f1(v.roomArea) + 'm²) = ' + f2(v.ratio) + '배');
    var vn = $('verdictNext'); if (vn) vn.innerHTML = nextText(p, v);

    // SVG 방 바닥 겹침 도면
    var g = geom(v);
    setAttr('floorSvg', 'data-state', v.state);
    setAttr('floorSvg', 'data-ratio', f2(v.ratio));
    setAttr('coverRect', 'x', String(g.cover.x));
    setAttr('coverRect', 'y', String(g.cover.y));
    setAttr('coverRect', 'width', String(g.cover.w));
    setAttr('coverRect', 'height', String(g.cover.h));
    if (g.over) setAttr('coverRect', 'stroke-dasharray', '5 3'); else $('coverRect') && $('coverRect').removeAttribute('stroke-dasharray');
    setAttr('roomHatch', 'opacity', String(g.hatch));

    var texts;
    if (v.state === 'under') {
      var next = nextCoverFor(v.roomArea);
      texts = {
        kicker: '안 덮이는 바닥', big: f1(v.uncoveredM2) + 'm² (' + f1(v.uncoveredPyeong) + '평)',
        big2: next ? '다음 순위 ' + next.pos + '위 ' + f1(next.areaM2) + 'm²' : '매칭 ' + D.matched.length + '개 전부 미달',
        formula: '공시 ' + f1(D.judge.areaM2) + 'm² ÷ ' + p + '평 ' + f1(v.roomArea) + 'm² = ' + f2(v.ratio) + '배', note: '공시 표준사용면적 기준',
        dimText: f1(v.uncoveredM2) + 'm²'
      };
    } else if (v.state === 'fit') {
      texts = { kicker: '전체 덮임', big: '여유 +' + f1(v.surplusM2) + 'm²', big2: p + '평 ' + f1(v.roomArea) + 'm²를 모두 덮음', formula: '공시 ' + f1(D.judge.areaM2) + 'm² ÷ ' + p + '평 ' + f1(v.roomArea) + 'm² = ' + f2(v.ratio) + '배', note: '공시 표준사용면적 기준', dimText: '' };
    } else {
      texts = { kicker: '과잉 스펙', big: f2(v.ratio) + '배 과잉', big2: '+' + f1(v.surplusM2) + 'm² 초과', formula: '공시 ' + f1(D.judge.areaM2) + 'm² ÷ ' + p + '평 ' + f1(v.roomArea) + 'm² = ' + f2(v.ratio) + '배', note: '공시 표준사용면적 기준', dimText: '' };
    }
    setText('svgKicker', texts.kicker); setText('svgBig', texts.big); setText('svgBig2', texts.big2);
    setText('svgFormula', texts.formula); setText('svgNote', texts.note);
    var dg = $('dimGroup');
    if (g.dim) {
      if (dg) dg.style.display = '';
      setAttr('dimLine', 'x1', String(g.dim.x1)); setAttr('dimLine', 'y1', String(g.dim.y)); setAttr('dimLine', 'x2', String(g.dim.x2)); setAttr('dimLine', 'y2', String(g.dim.y));
      setAttr('dimTick1', 'x1', String(g.dim.x1)); setAttr('dimTick1', 'y1', String(g.dim.y - g.dim.tick)); setAttr('dimTick1', 'x2', String(g.dim.x1)); setAttr('dimTick1', 'y2', String(g.dim.y + g.dim.tick));
      setAttr('dimTick2', 'x1', String(g.dim.x2)); setAttr('dimTick2', 'y1', String(g.dim.y - g.dim.tick)); setAttr('dimTick2', 'x2', String(g.dim.x2)); setAttr('dimTick2', 'y2', String(g.dim.y + g.dim.tick));
      setAttr('dimText', 'x', String(g.dim.labelX)); setAttr('dimText', 'y', String(g.dim.labelY));
      setText('dimText', texts.dimText);
    } else if (dg) { dg.style.display = 'none'; }

    // 1~5위 실면적 판정표
    var rows = document.querySelectorAll('#topTable li[data-top-pos]');
    for (var i = 0; i < rows.length; i++) {
      var a = rows[i].getAttribute('data-area');
      var area = parseFloat(a);
      if (!isFinite(area)) continue;
      var rv2 = verdictFor(area, p);
      rows[i].setAttribute('data-state', rv2.state);
      var vEl = rows[i].querySelector('[data-verdict]');
      if (vEl) vEl.textContent = rowText(rv2);
    }
    // 1~20위 매칭 모델 목록
    var mlist = document.querySelectorAll('#matchedListUl li[data-area]');
    for (var m = 0; m < mlist.length; m++) {
      var ma = parseFloat(mlist[m].getAttribute('data-area'));
      if (!isFinite(ma)) continue;
      var mv = verdictFor(ma, p);
      mlist[m].setAttribute('data-state', mv.state);
      var mvEl = mlist[m].querySelector('[data-verdict]');
      if (mvEl) { mvEl.setAttribute('data-state', mv.state); mvEl.textContent = rowText(mv); }
    }

    // 저장 · URL · 이어보기 링크 — 사용자가 슬라이더를 움직이면 항상 localStorage(ttg.pyeong)에 저장
    if (slider) { writeSaved(p); saved = p; }
    var savedState = $('savedState');
    if (savedState) {
      if (D.pyeong !== 12 || saved) { savedState.setAttribute('data-saved', String(p)); savedState.textContent = '내 평수 ' + p + '평 저장됨(이 기기)'; }
    }
    var share = $('shareText');
    if (share) {
      var shareText = '[안 덮이는 거실] ' + p + '평(' + f1(v.roomArea) + 'm²) 거실 판정: ' + buildH1(p, v) + ' · ' + suffix() + '.';
      share.textContent = shareText;
      share.setAttribute('data-share', shareText);
    }
    updateResumeSlot(p);
    updateNavLinks(p);
    try {
      if (window.history && window.history.replaceState) {
        var week = null;
        try { week = new URLSearchParams(location.search).get('week'); } catch (e2) { week = null; }
        var url = location.pathname + '?p=' + p + (week ? '&week=' + encodeURIComponent(week) : '');
        window.history.replaceState(null, '', url);
      }
    } catch (e) { /* 무시 */ }
  }

  if (slider) {
    slider.addEventListener('input', render);
    slider.addEventListener('change', render);
  }

  // 페이지 로드: URL ?p= 있으면 그 값으로(SSR과 동일), 무파라미터 기본 진입은 SSR 12평 그대로 둔다
  var initialP = urlP != null ? parseInt(urlP, 10) : D.pyeong;
  if (slider && isFinite(initialP) && parseInt(slider.value, 10) !== initialP) slider.value = String(initialP);
  if (slider && (urlP != null || D.pyeong !== 12)) render();
  updateResumeSlot(D.pyeong);
  // 질문 전환 링크에 저장된 내 평수 붙이기 (기본 진입 12평 링크는 그대로)
  (function attachSavedP() {
    if (!saved) return;
    var links = document.querySelectorAll('.qnav a.qnav-link');
    for (var i = 0; i < links.length; i++) {
      var w = links[i].textContent && links[i].getAttribute('aria-current');
      if (w === 'page') continue;
      var href = links[i].getAttribute('href') || '';
      if (href.indexOf('?p=') !== -1) continue;
      links[i].setAttribute('href', href + '?p=' + saved);
    }
  })();
})();
