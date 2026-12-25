/* 한 달 뒤 고지서 — 브라우저 계산 (lib/kepco_tariff.js 와 같은 식) · v2.2 */
(function () {
  'use strict';
  var el = document.getElementById('page-data');
  if (!el || !window.KepcoTariff) return;
  var D = JSON.parse(el.textContent);
  var T = window.KepcoTariff;
  var $ = function (id) { return document.getElementById(id); };
  var slider = $('kwh');
  var billForm = $('billForm');
  var billInput = $('bill');
  var meterSvg = $('meterSvg');
  var powerBtn = $('powerBtn');
  var meterBox = $('meterBox');
  var stamp = $('stamp');
  var stampTextEl = $('stampText');
  var meterNeedle = $('meterNeedle');
  var meterReadout = $('meterReadout');
  var sharePngBtn = $('sharePngBtn');
  var powerState = { on: false, raf: 0 };
  var fmt = function (n) { return Math.round(Number(n) || 0).toLocaleString('en-US'); };
  var fmt2 = function (n) { return Number(n).toFixed(2); };
  var pct1 = function (n) { return Number(n).toFixed(1); };
  var shareNow = D.shareText || '';
  var clampKwh = function (k) { return Math.max(150, Math.min(600, Math.round(Number(k) || 360))); };

  // ── v2.4 지난달 고지서 금액(원) → kWh 역산기 ──
  function billNextText(kwhVal) {
    var nc = T.nextCliff(kwhVal, D.month);
    if (!nc) return '이미 최고 구간';
    return nc.label + '까지 ' + Math.max(0, nc.kwh - kwhVal) + 'kWh 남음';
  }
  function updateBillOut(base) {
    if ($('billKwh')) $('billKwh').textContent = String(base);
    if ($('billNext')) $('billNext').textContent = billNextText(base);
  }
  function applyBill() {
    if (!billInput || !slider) return false;
    var raw = String(billInput.value || '').replace(/[^0-9]/g, '');
    if (!raw) return false;
    var inv = T.kwhForBill(Number(raw), D.month);
    if (!inv) return false;
    var k = clampKwh(inv.kwh);
    slider.value = String(k);
    render();
    var f = $('billFrom');
    if (!f && $('billOut')) { f = document.createElement('span'); f.id = 'billFrom'; f.className = 'bill-from'; $('billOut').appendChild(f); }
    if (f) f.textContent = '지난달 고지서 ' + fmt(Number(raw)) + '원에서 역산' + (inv.diff > 0 ? ' · 가장 가까운 금액 ' + fmt(inv.total) + '원' : '');
    toast('지난달 고지서 ' + fmt(Number(raw)) + '원 → ' + k + 'kWh로 역산했습니다');
    return true;
  }
  if (billForm) billForm.addEventListener('submit', function (e) { if (applyBill()) e.preventDefault(); });
  if (billInput) billInput.addEventListener('change', function () { applyBill(); });

  // ── v2.4 아날로그 전력계 바늘 · 회전 원반 · 주홍 도장 ──
  var METER_CX = 48, METER_CY = 50;
  function meterAngle(k) {
    var v = Math.max(150, Math.min(600, Number(k) || 150));
    return -120 + (v - 150) * (240 / 450);
  }
  function setNeedle(k) {
    if (meterNeedle) meterNeedle.setAttribute('transform', 'rotate(' + (Math.round(meterAngle(k) * 10) / 10) + ' ' + METER_CX + ' ' + METER_CY + ')');
  }
  function meterTargets() {
    var kwhNow = slider ? parseInt(slider.value, 10) : D.kwh;
    if (!isFinite(kwhNow)) kwhNow = D.kwh;
    var base = kwhNow + (D.added || 0);
    var c = powerBtn ? parseFloat(powerBtn.getAttribute('data-c')) : D.c;
    if (!isFinite(c)) c = D.c;
    var d = T.deltaForProduct(base, c, D.month);
    return { base: base, after: d.after.kwh, d: d };
  }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function animateNeedle(from, to, done) {
    if (powerState.raf) cancelAnimationFrame(powerState.raf);
    var t0 = null, dur = 1000;
    function step(ts) {
      if (t0 === null) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur);
      setNeedle(from + (to - from) * easeOut(p));
      if (p < 1) powerState.raf = requestAnimationFrame(step);
      else { powerState.raf = 0; if (done) done(); }
    }
    powerState.raf = requestAnimationFrame(step);
  }
  // ── v2.5 에너지효율 라벨 뒤집기 (라벨 → 실제 고지서) ──
  var labelFlipped = false;
  function setLabelFlip(v) {
    labelFlipped = !!v;
    var box = $('labelFlip'), btn = $('labelFlipBtn');
    if (box) box.setAttribute('data-flipped', labelFlipped ? '1' : '0');
    if (btn) {
      btn.setAttribute('aria-pressed', labelFlipped ? 'true' : 'false');
      btn.textContent = labelFlipped ? '다시 라벨로 뒤집기 ◂' : '라벨 뒤집어 실제 고지서 보기 ▸';
    }
    document.body.setAttribute('data-label-flip', labelFlipped ? '1' : '0');
  }
  function updateLabelFlip(dA) {
    if ($('lfLabel')) $('lfLabel').textContent = '월 ' + fmt(dA.labelMonthlyCost) + '원';
    if ($('lfBill')) $('lfBill').textContent = '+' + fmt(dA.deltaBill) + '원/월';
    if ($('lfGap')) $('lfGap').textContent = '라벨보다 월 ' + (dA.hiddenGap >= 0 ? '+' : '−') + fmt(Math.abs(dA.hiddenGap)) + '원';
    if ($('lfBackSub')) {
      var baseD = dA.after.baseFee - dA.before.baseFee;
      var sub = (dA.crossedCliff && dA.cliff ? fmt(dA.cliff.kwh) + 'kWh 문턱 돌파(+1단계) · ' : (dA.cliff ? fmt(dA.cliff.kwh) + 'kWh까지 ' + dA.remainingToCliff + 'kWh · ' : '')) + tierAfterLabel(dA.tierAfter) + (baseD ? ' · 기본요금 ' + (baseD > 0 ? '+' : '−') + fmt(Math.abs(baseD)) + '원' : '');
      $('lfBackSub').textContent = sub;
    }
    if ($('lfInlineLabel')) $('lfInlineLabel').textContent = fmt(dA.labelMonthlyCost) + '원';
    if ($('lfInlineBill')) $('lfInlineBill').textContent = '+' + fmt(dA.deltaBill) + '원/월';
  }
  var labelFlipBtn = $('labelFlipBtn');
  if (labelFlipBtn) labelFlipBtn.addEventListener('click', function () { setLabelFlip(!labelFlipped); });

  function setPower(on) {
    if (!powerBtn) return;
    var m = meterTargets();
    powerState.on = !!on;
    powerBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    powerBtn.setAttribute('data-power', on ? 'on' : 'off');
    if (meterBox) { meterBox.classList.toggle('is-on', !!on); meterBox.setAttribute('data-powered', on ? '1' : '0'); }
    var crossed = !!(m.d.crossedCliff && m.d.cliff);
    if (on) {
      if (stamp) { stamp.classList.remove('is-stamped'); stamp.setAttribute('data-stamped', '0'); void stamp.offsetWidth; }
      animateNeedle(m.base, m.after);
      setTimeout(function () {
        if (!powerState.on) return;
        if (stamp && crossed) { stamp.classList.add('is-stamped'); stamp.setAttribute('data-stamped', '1'); document.body.setAttribute('data-stamp', '1'); }
        setLabelFlip(true);
        toast(crossed ? ('주홍 도장 — ' + m.base + ' → ' + m.after + 'kWh, ' + m.d.cliff.kwh + 'kWh 돌파 +' + fmt(m.d.deltaBill) + '원/월') : (m.base + ' → ' + m.after + 'kWh'));
      }, crossed ? 780 : 1000);
    } else {
      if (stamp) { stamp.classList.remove('is-stamped'); stamp.setAttribute('data-stamped', '0'); document.body.removeAttribute('data-stamp'); }
      setLabelFlip(false);
      animateNeedle(m.after, m.base);
    }
  }
  if (powerBtn) powerBtn.addEventListener('click', function () { setPower(!powerState.on); });

  // ── v2.4 재방문 스냅샷 (localStorage ttg.snap) — 다음 측정주에 1위가 바뀌면 고지서 차이를 알려 준다 ──
  var SNAP_KEY = 'ttg.snap';
  function readSnap() { try { var s = JSON.parse(localStorage.getItem(SNAP_KEY) || 'null'); return (s && s.week) ? s : null; } catch (e) { return null; } }
  function writeSnap(o) { try { localStorage.setItem(SNAP_KEY, JSON.stringify(o)); } catch (e) { /* 저장소 사용 불가 */ } }
  function signedWonPlain(v) { return (v >= 0 ? '+' : '−') + fmt(Math.abs(v)); }
  function updateVisit() {
    var vl = $('visitLine'); if (!vl) return;
    var m = meterTargets();
    var dA = m.d;
    var snap = readSnap();
    if (!snap) {
      vl.setAttribute('data-visit', 'first');
      vl.textContent = '첫 방문 — 이 기기에 우리 집 고지서를 저장해 두면 다음 측정주(새 판)에 AI 1위가 바뀔 때 고지서 차이를 알려 드립니다.';
    } else if (snap.week === D.weekStart) {
      vl.setAttribute('data-visit', 'same-week');
      var topSame = snap.topName === D.topName;
      var kwhSame = Number(snap.kwh) === m.base;
      var billSame = snap.deltaBill != null && Number(snap.deltaBill) === dA.deltaBill;
      if (topSame && kwhSame && billSame) {
        vl.textContent = '지난 방문(' + snap.week + ' 판) ' + snap.kwh + 'kWh 그대로 — AI 1위 ' + D.topName + ' 유지 · 고지서 +' + fmt(dA.deltaBill) + '원/월 그대로';
      } else {
        vl.textContent = '지난 방문(' + snap.week + ' 판) ' + snap.kwh + 'kWh → 지금 ' + m.base + 'kWh · AI 1위 ' + (topSame ? D.topName + ' 유지' : snap.topName + ' → ' + D.topName) + ' · 고지서 ' + ((snap.deltaBill != null ? '+' + fmt(snap.deltaBill) + '원/월 → ' : '') + '+' + fmt(dA.deltaBill) + '원/월' + (billSame ? ' 그대로' : ''));
      }
    } else {
      vl.setAttribute('data-visit', 'new-week');
      var diff = dA.deltaBill - (snap.deltaBill == null ? dA.deltaBill : snap.deltaBill);
      vl.textContent = '새 측정주 ' + D.weekStart + ' — 지난 방문(' + snap.week + ' 판) ' + snap.topName + ' → 이번 주 ' + D.topName + (snap.topName !== D.topName ? (' · 우리 집 고지서 ' + signedWonPlain(diff) + '원/월') : ' (1위 유지)');
    }
    writeSnap({ week: D.weekStart, kwh: m.base, topName: D.topName, deltaBill: dA.deltaBill, brand: D.h1 && D.h1.brand, at: Date.now() });
  }

  // ── localStorage ttg.added (보유 가전 누적 kWh) — 기본 진입(무파라미터)에서는 SSR 렌더를 절대 덮어쓰지 않음 ──
  var LS_KEY = 'ttg.added';
  function readSaved() {
    try {
      var v = parseFloat(localStorage.getItem(LS_KEY) || '');
      return isFinite(v) && v > 0 ? Math.round(v * 10) / 10 : 0;
    } catch (e) { return 0; }
  }
  function writeSaved(v) {
    try {
      var n = Number(v) || 0;
      if (n > 0) localStorage.setItem(LS_KEY, String(Math.round(n * 10) / 10));
      else localStorage.removeItem(LS_KEY);
    } catch (e) { /* 저장소 사용 불가 */ }
  }
  // URL 에 ?added= 가 있으면 그 값으로 저장, 없으면 저장된 값을 읽기만 한다(렌더용 기본값은 서버 SSR kwh 그대로)
  var savedAdded = readSaved();
  if (D.added > 0) { writeSaved(D.added); savedAdded = D.added; }

  // #heroLead — 서버 SSR(heroLeadText)과 같은 템플릿, 슬라이더 조작 시 kWh·라벨·증가액을 함께 갱신
  function heroLeadText(item, base, label, deltaBill) {
    return 'AI 추천이 숨긴 누진세 고지서 판독기';
  }

  // v2.3 판정 밴드 · 인라인 SVG ① 게이지 · #combo 3종 세트 대조 (서버 SSR 과 같은 식·같은 문구)
  var T1 = D.t1 || 200, T2 = D.t2 || 400;
  function gaugeX(kwh) {
    var k = Math.max(150, Math.min(600, Number(kwh) || 150));
    return Math.round((16 + (k - 150) * (326 / 450)) * 10) / 10;
  }
  function tierAfterLabel(n) {
    if (n === 4) return '4구간 슈퍼유저 847원/kWh';
    return n + '구간 ' + (n === 3 ? '363원/kWh' : (n === 2 ? '258원/kWh' : '151원/kWh'));
  }
  function verdictFor(dAI, dKEA) {
    var aiAfter = dAI.after.kwh, keaAfter = dKEA.after.kwh;
    var keaTail = 'KEA 효율 3종 ' + keaAfter + 'kWh' +
      ((dKEA.crossedCliff && dKEA.cliff) ? ' 돌파' : ' · ' + dKEA.tierAfter + '구간 유지') +
      ' · 1년 차이 ' + fmt(Math.abs((dAI.deltaBill - dKEA.deltaBill) * 12)) + '원';
    if (dAI.crossedCliff && dAI.cliff) {
      return { state: 'crossed', tag: '판정: 넘음', text: 'AI 추천 가전 3종 조합 ' + fmt2(D.combo.aiKwh) + 'kWh를 그대로 들이면 ' + aiAfter + 'kWh — ' + fmt(dAI.cliff.kwh) + 'kWh 누진 절벽 돌파(+1단계, ' + tierAfterLabel(dAI.tierAfter) + ')', sub: keaTail };
    }
    if (dAI.before.tier >= 3) {
      var rate = dAI.before.tier === 4 ? '슈퍼유저 847원/kWh' : '3구간 363원/kWh';
      return { state: 'already', tag: '판정: 이미 ' + (dAI.before.tier === 4 ? '4구간' : '3구간'), text: '이미 ' + rate + ' — AI 추천 가전 3종 조합 ' + fmt2(D.combo.aiKwh) + 'kWh로 ' + aiAfter + 'kWh', sub: keaTail };
    }
    return { state: 'safe', tag: '판정: 안 넘음', text: 'AI 추천 가전 3종 조합 ' + fmt2(D.combo.aiKwh) + 'kWh를 더해도 ' + aiAfter + 'kWh — ' + (dAI.remainingToCliff > 0 ? (fmt(dAI.cliff.kwh) + 'kWh 누진 절벽까지 ' + dAI.remainingToCliff + 'kWh 남음') : (fmt(dAI.cliff.kwh) + 'kWh 절벽선에 딱 걸림(돌파 직전)')), sub: keaTail };
  }
  function signedWon(v) { return (v >= 0 ? '+' : '−') + fmt(Math.abs(v)); }

  function cliffNote(before) {
    if (before.tier === 1) return '*' + before.t1 + 'kWh 초과 시 기본요금 +690원 &amp; 단가 214.6원(세후 약 258원) 구간 진입';
    if (before.tier === 2) return '*' + before.t2 + 'kWh 초과 시 기본요금 +5,700원 &amp; 단가 307.3원(세후 약 363원) 구간 진입';
    if (before.tier === 3 && before.isSuperMonth) return '*1,000kWh 초과 시 슈퍼유저 736.2원/kWh(세후 약 847원) 구간 진입';
    return '*현재 3구간(307.3원/kWh) — 이 계절(3~6·9~11월)은 1,000kWh 초과분에도 슈퍼유저 단가가 붙지 않습니다';
  }

  // 질문별 H1 동적 템플릿 (§3-4) — page-data.h1 값 + 현재 슬라이더 계산값으로 다시 쓴다
  function buildH1(base, dA, dC) {
    var H = D.h1 || {};
    if (H.variant === 'dehumidifier') {
      var threshold;
      if (dA.crossedCliff && dA.cliff) threshold = fmt(dA.cliff.kwh) + 'kWh 돌파';
      else if (dA.cliff) threshold = fmt(dA.cliff.kwh) + 'kWh 문턱까지 ' + dA.remainingToCliff + 'kWh';
      else threshold = '최고 구간';
      var diff = dC ? Math.abs(dA.deltaBill - dC.deltaBill) * 12 : 0;
      return base + 'kWh에 AI 1위 ' + H.brand + ' ' + H.itemKo + ' 더하면 ' + threshold + ' — 1년 ' + fmt(diff) + '원 차이';
    }
    if (H.variant === 'air_purifier') {
      return 'AI 1위 ' + H.brand + '의 1등급 최저 모델, 자사 평균보다 전력 ' + pct1(H.pctMore) + '% 더 씀';
    }
    if (H.variant === 'vacuum') {
      var diff2 = dC ? Math.abs(dA.deltaBill - dC.deltaBill) * 12 : 0;
      return H.brand + ' 청소기 vs 공시 최저 모델 — 1년 ' + fmt(diff2) + '원 차이, 1등급 ' + H.grade1Count + '개';
    }
    return $('h1').textContent;
  }

  // 질문별 한 줄 공유 카드 (§3) — 서버 SSR copy.share 와 같은 식
  function buildShare(base, dA, dC) {
    var H = D.h1 || {};
    if (H.variant === 'dehumidifier') {
      var ph;
      if (dA.crossedCliff && dA.cliff) ph = dA.cliff.kwh + 'kWh 누진 문턱을 넘어';
      else if (dA.cliff) ph = dA.cliff.kwh + 'kWh 문턱까지 ' + dA.remainingToCliff + 'kWh 남은 채';
      else ph = '최고 구간에서';
      var diff = dC ? Math.abs(dA.deltaBill - dC.deltaBill) * 12 : 0;
      return '[한 달 뒤 고지서] 우리 집 ' + base + 'kWh에 AI 1위 ' + H.brand + ' 제습기(평균 ' + fmt2(H.aKwh) + 'kWh)를 더하면 ' + ph + ' 월 +' + fmt(dA.deltaBill) + '원, AI가 한 번도 언급 안 한 최저 전력 모델(' + H.cShortBrand + ' ' + H.cModel + ', ' + fmt2(H.cKwh) + 'kWh)과 1년 ' + fmt(diff) + '원 차이가 납니다.';
    }
    if (H.variant === 'air_purifier') {
      var dB = D.compare && D.compare.B ? T.deltaForProduct(base, D.compare.B.kwh, D.month).deltaBill : 0;
      var diffAB = Math.abs(dA.deltaBill - dB) * 12;
      return '[한 달 뒤 고지서] 공기청정기 ' + H.totalBrands + '개 브랜드 중 AI 언급은 ' + H.mentionedBrands + '곳뿐. AI 1위 ' + H.brand + '조차 최근 1등급 최저 모델(' + fmt2(H.g1Kwh) + 'kWh)이 자사 평균(' + fmt2(H.aKwh) + 'kWh)보다 전력을 ' + pct1(H.pctMore) + '% 더 쓰고, 자사 최저 모델(' + fmt2(D.compare.B.kwh) + 'kWh)과는 1년 ' + fmt(diffAB) + '원 차이입니다.';
    }
    if (H.variant === 'vacuum') {
      var diff3 = dC ? Math.abs(dA.deltaBill - dC.deltaBill) * 12 : 0;
      return '[한 달 뒤 고지서] 공시 청소기 ' + H.modelCount + '개 모델 중 1등급은 ' + H.grade1Count + '개! AI 1위 ' + H.brand + ' 청소기 평균(' + fmt2(H.aKwh) + 'kWh, +' + fmt(dA.deltaBill) + '원/월)과 공시 최저 모델(' + H.cModel + ', ' + fmt2(H.cKwh) + 'kWh, +' + fmt(dC ? dC.deltaBill : 0) + '원/월)은 1년 고지서 ' + fmt(diff3) + '원 차이입니다.';
    }
    return shareNow;
  }

  function breakdownHtml(d) {
    var bd = d.before, ad = d.after;
    return '<dt>기본요금 (' + fmt(bd.baseFee) + ' → ' + fmt(ad.baseFee) + '원)</dt><dd>' + (ad.baseFee - bd.baseFee >= 0 ? '+' : '') + fmt(ad.baseFee - bd.baseFee) + '원</dd>' +
      '<dt>전력량요금 (' + fmt(bd.energyFee) + ' → ' + fmt(ad.energyFee) + '원)</dt><dd>+' + fmt(ad.energyFee - bd.energyFee) + '원</dd>' +
      '<dt>기후환경요금 (9원/kWh)</dt><dd>+' + fmt(ad.climateFee - bd.climateFee) + '원</dd>' +
      '<dt>연료비조정 (+5원/kWh · 2026 Q4)</dt><dd>+' + fmt(ad.fuelFee - bd.fuelFee) + '원</dd>' +
      '<dt>전기요금계</dt><dd>' + fmt(bd.subtotal) + ' → ' + fmt(ad.subtotal) + '원</dd>' +
      '<dt>부가가치세 (10%)</dt><dd>+' + fmt(ad.vat - bd.vat) + '원</dd>' +
      '<dt>전력산업기반기금 (2.7%)</dt><dd>+' + fmt(ad.fund - bd.fund) + '원</dd>' +
      '<dt class="sum">최종 청구액 (' + bd.kwh + ' → ' + ad.kwh + 'kWh)</dt><dd class="sum">' + fmt(bd.total) + ' → ' + fmt(ad.total) + '원</dd>';
  }

  function savingText(v) {
    if (v == null) return '';
    if (v > 0) return '연 ' + fmt(v) + '원 절감';
    if (v === 0) return '브랜드 내 전 모델 동일 구간(연간 차이 0원)';
    return '연 ' + fmt(-v) + '원 더 나옴';
  }

  // ── v2.5 살 후보 담기 (localStorage ttg.cand) — 재방문하면 후보와 새 주 고지서를 다시 비교 ──
  var CAND_KEY = 'ttg.cand';
  function readCand() { try { var c = JSON.parse(localStorage.getItem(CAND_KEY) || 'null'); return (c && c.slug) ? c : null; } catch (e) { return null; } }
  function writeCand(o) { try { if (o) localStorage.setItem(CAND_KEY, JSON.stringify(o)); else localStorage.removeItem(CAND_KEY); } catch (e) { /* 저장소 사용 불가 */ } }
  function updateCand(dA) {
    var btn = $('candBtn'), line = $('candLine');
    var c = readCand();
    var mine = c && c.slug === D.slug;
    if (btn) {
      btn.setAttribute('aria-pressed', mine ? 'true' : 'false');
      btn.textContent = mine ? '살 후보에 담김 (누르면 빼기)' : '살 후보에 담기';
    }
    if (line) {
      if (mine) {
        var w = (dA && dA.deltaBill != null) ? dA.deltaBill : 0;
        var sameWeek = c.week === D.weekStart;
        line.setAttribute('data-cand', c.model || '');
        line.textContent = '살 후보 ' + (c.brand ? c.brand + ' ' : '') + c.model + ' 담김 — ' + (sameWeek ? '이번 주' : '지난 방문(' + (c.week || '') + ') 이후 새 측정주 ' + D.weekStart) + ' AI 1위 ' + D.topName + ' 고지서 +' + fmt(w) + '원/월과 같이 비교합니다.';
      } else {
        line.setAttribute('data-cand', '');
        line.textContent = '';
      }
    }
    return mine;
  }
  var candBtn = $('candBtn');
  if (candBtn) candBtn.addEventListener('click', function () {
    var c = readCand();
    if (c && c.slug === D.slug) {
      writeCand(null);
      toast('살 후보에서 뺐습니다');
    } else {
      var na = D.na || {};
      var alt = na.kind === 'C' ? (D.compare && D.compare.C) : (D.compare && D.compare.B);
      var base = (slider ? parseInt(slider.value, 10) : D.kwh) + (D.added || 0);
      var dA = T.deltaForProduct(base, D.c, D.month);
      var saveYear = 0;
      if (alt) { var dd = T.deltaForProduct(base, alt.kwh, D.month); saveYear = Math.max(0, (dA.deltaBill - dd.deltaBill) * 12); }
      writeCand({ slug: D.slug, week: D.weekStart, model: na.model || D.altModel, brand: na.brand || '', kwh: na.kwh || D.bKwh, saveYear: saveYear, at: Date.now() });
      toast('살 후보에 담았습니다 — 다음에 다시 오면 이 후보와 새 주 고지서를 같이 보여 드립니다');
    }
    updateCand(meterTargets().d);
  });

  function render() {
    var kwh = parseInt(slider.value, 10);
    if (!isFinite(kwh)) kwh = D.kwh;
    var base = kwh + (D.added || 0);
    var dA = T.deltaForProduct(base, D.c, D.month);
    var dB = D.bKwh != null ? T.deltaForProduct(base, D.bKwh, D.month) : null;
    var dC = D.cKwh != null ? T.deltaForProduct(base, D.cKwh, D.month) : null;

    if ($('heroLead')) $('heroLead').textContent = heroLeadText(D.h1 && D.h1.itemKo, base, dA.labelMonthlyCost, dA.deltaBill);
    $('h1').textContent = buildH1(base, dA, dC);
    $('billNow').textContent = fmt(dA.before.total) + '원';
    $('kwhNow').textContent = String(base);
    $('deltaVal').textContent = '+' + fmt(dA.deltaBill) + '원/월';
    if ($('annualDelta')) $('annualDelta').textContent = '+' + fmt(dA.deltaBill * 12) + '원';
    if ($('billFlow')) $('billFlow').textContent = fmt(dA.before.total) + ' → ' + fmt(dA.after.total) + '원';
    var tag = $('cliffTag');
    if (dA.crossedCliff && dA.cliff) {
      tag.textContent = '[' + dA.cliff.kwh + 'kWh 누진 ' + (dA.tierAfter === 4 ? '슈퍼유저' : dA.tierAfter + '구간') + ' 돌파]';
      tag.classList.add('is-open');
    } else if (dA.cliff) {
      tag.textContent = '[' + dA.cliff.kwh + 'kWh 문턱까지 ' + dA.remainingToCliff + 'kWh]';
      tag.classList.remove('is-open');
    } else {
      tag.textContent = '[최고 구간]';
      tag.classList.remove('is-open');
    }
    if ($('gapVal')) $('gapVal').textContent = (dA.hiddenGap >= 0 ? '+' : '−') + fmt(Math.abs(dA.hiddenGap)) + '원';
    if ($('labelCost')) $('labelCost').textContent = fmt(dA.labelMonthlyCost) + '원';
    if ($('breakdown')) $('breakdown').innerHTML = breakdownHtml(dA);
    if ($('cliffNote')) $('cliffNote').innerHTML = cliffNote(dA.before);

    // v2.4 금액 역산기 동기화 · 결과 줄 · 아날로그 전력계 바늘 · 도장 문구(SSR 과 같은 식)
    updateBillOut(base);
    if (billInput && document.activeElement !== billInput) billInput.value = String(dA.before.total);
    if (meterSvg) {
      var crossedNow = !!(dA.crossedCliff && dA.cliff);
      setNeedle(powerState.on ? dA.after.kwh : base);
      if (stampTextEl) stampTextEl.textContent = crossedNow ? (fmt(dA.cliff.kwh) + 'kWh 돌파 · +' + fmt(dA.deltaBill) + '원/월') : (dA.cliff ? (fmt(dA.cliff.kwh) + '까지 ' + dA.remainingToCliff + 'kWh 남음 · +' + fmt(dA.deltaBill) + '원/월') : ('+' + fmt(dA.deltaBill) + '원/월'));
      if (meterReadout) meterReadout.textContent = base + ' → ' + dA.after.kwh + 'kWh' + (crossedNow ? ' · ' + fmt(dA.cliff.kwh) + 'kWh 돌파' : (dA.cliff ? ' · ' + fmt(dA.cliff.kwh) + '까지 ' + dA.remainingToCliff + 'kWh 남음' : ''));
    }

    // v2.5 D-day 절벽 카운트다운 · 에너지효율 라벨 뒤집기 값 · 바로 할 일 절감액
    var dl = $('ddayLine');
    if (dl) {
      var ncD = T.nextCliff(base, D.month);
      if (ncD && D.c > 0 && ncD.kwh > base) {
        var remD = ncD.kwh - base;
        var daysD = Math.max(1, Math.round(remD / D.c * 30));
        dl.style.display = '';
        dl.setAttribute('data-days', String(daysD));
        dl.innerHTML = '<strong>D-' + daysD + '</strong> 이 제품을 쓰면 ' + daysD + '일 뒤 ' + fmt(ncD.kwh) + 'kWh 돌파 · 하루 ' + fmt2(D.c / 30) + 'kWh';
      } else {
        dl.style.display = 'none';
      }
    }
    updateLabelFlip(dA);
    if ($('naSave') && D.na) {
      var altD = D.na.kind === 'C' ? dC : dB;
      if (altD) $('naSave').textContent = '연 ' + fmt(Math.max(0, (dA.deltaBill - altD.deltaBill) * 12)) + '원 절감';
    }

    // A/B/C 1년 고지서 맞대결 갱신
    if ($('compareAMonth')) $('compareAMonth').textContent = '+' + fmt(dA.deltaBill) + '원/월';
    if ($('compareAAnnual')) $('compareAAnnual').textContent = fmt(dA.deltaBill * 12) + '원';
    if (dB) {
      if ($('compareBMonth')) $('compareBMonth').textContent = '+' + fmt(dB.deltaBill) + '원/월';
      if ($('compareBAnnual')) $('compareBAnnual').textContent = fmt(dB.deltaBill * 12) + '원';
      if ($('compareBSave')) $('compareBSave').textContent = savingText((dA.deltaBill - dB.deltaBill) * 12);
    }
    if (dC) {
      if ($('compareCMonth')) $('compareCMonth').textContent = '+' + fmt(dC.deltaBill) + '원/월';
      if ($('compareCAnnual')) $('compareCAnnual').textContent = fmt(dC.deltaBill * 12) + '원';
      if ($('compareCSave')) $('compareCSave').textContent = savingText((dA.deltaBill - dC.deltaBill) * 12);
    }

    // #revisitBar — 합산 담기 링크·하계 예고(7~8월 vs 12월)·같은 kWh를 슬라이더 값과 동기화
    var rbAdd = $('addLink');
    var addTarget = Math.round((base - kwh + D.c) * 10) / 10;
    var afterAdd = T.calcKepcoBill(base + D.c, D.month).kwh;
    if ($('addDetail')) $('addDetail').textContent = '+' + fmt2(D.c) + 'kWh → ' + afterAdd + 'kWh';
    if (rbAdd) rbAdd.setAttribute('href', '/q/' + encodeURIComponent(D.slug) + '?kwh=' + kwh + '&month=' + D.month + '&added=' + addTarget);
    var rbSummer = $('summerLink');
    if (rbSummer) {
      var s7 = T.deltaForProduct(base, D.c, 7);
      var s12 = T.deltaForProduct(base, D.c, 12);
      var sDiff = s7.deltaBill - s12.deltaBill;
      var sameKwh = T.calcKepcoBill(base + D.c, 7).kwh;
      if ($('summerLead')) $('summerLead').textContent = '7~8월엔 같은 ' + sameKwh + 'kWh도';
      if ($('summerText')) $('summerText').textContent = '+' + fmt(s7.deltaBill) + '원/월';
      if ($('summerCmp')) $('summerCmp').textContent = '12월 +' + fmt(s12.deltaBill) + '원 대비 ' + (sDiff < 0 ? '-' : '+') + fmt(Math.abs(sDiff)) + '원';
      rbSummer.setAttribute('href', '/q/' + encodeURIComponent(D.slug) + '?kwh=' + kwh + '&month=7&added=' + addTarget);
    }
    var rbClear = $('clearLink');
    if (rbClear) rbClear.setAttribute('href', '/q/' + encodeURIComponent(D.slug) + '?kwh=' + kwh + '&month=' + D.month);

    // v2.3 판정 밴드 · 인라인 SVG ① 게이지 · #combo 3종 세트 대조 · 인라인 SVG ② 막대
    if (D.combo) {
      var dComboAI = T.deltaForProduct(base, D.combo.aiKwh, D.month);
      var dComboKEA = T.deltaForProduct(base, D.combo.keaKwh, D.month);
      var vf = verdictFor(dComboAI, dComboKEA);
      var vl = $('verdictLine');
      if (vl) vl.setAttribute('data-verdict', vf.state);
      if ($('verdictTag')) $('verdictTag').textContent = vf.tag;
      if ($('verdictText')) $('verdictText').textContent = vf.text;
      if ($('verdictSub')) $('verdictSub').textContent = vf.sub;

      // SVG ① 절벽 게이지 — 기준 막대·KEA·AI 마커 위치/범례
      var gxB = gaugeX(base), gxK = gaugeX(dComboKEA.after.kwh), gxA = gaugeX(dComboAI.after.kwh);
      var gMin = Math.min(gxB, gxK), gMax = Math.max(gxB, gxK);
      function setSeg(id, x0, w) {
        var el = $(id);
        if (!el) return;
        el.setAttribute('x', String(Math.round(x0 * 10) / 10));
        el.setAttribute('width', String(Math.max(0, Math.round(w * 10) / 10)));
      }
      setSeg('gBaseBar', 16, gMin - 16);
      setSeg('gKeaBar', gMin, gMax - gMin);
      setSeg('gAiBar', gMax, gxA - gMax);
      if ($('gLegendBase')) $('gLegendBase').textContent = '■ ' + base + ' 기준';
      if ($('gLegendKea')) $('gLegendKea').textContent = '■ KEA ' + dComboKEA.after.kwh;
      if ($('gLegendAi')) $('gLegendAi').textContent = '■ AI ' + dComboAI.after.kwh + ((dComboAI.crossedCliff && dComboAI.cliff) ? ' 돌파' : '');
      var gSvg = $('cliffGaugeSvg');
      if (gSvg) gSvg.setAttribute('data-crossed', (dComboAI.crossedCliff && dComboAI.cliff) ? '1' : '0');
      if ($('gaugeDesc')) $('gaugeDesc').textContent = '150~600kWh 축. 기준 ' + base + 'kWh에서 KEA 효율 3종 ' + dComboKEA.after.kwh + 'kWh, AI 추천 3종 ' + dComboAI.after.kwh + 'kWh. ' + fmt(T2) + 'kWh 절벽에서 세후 363원/kWh로 단가가 오릅니다.';

      // #combo 카드·차이·SVG ②
      var cAI = dComboAI.deltaBill, cKEA = dComboKEA.deltaBill;
      var aAnn = cAI * 12, kAnn = cKEA * 12;
      if ($('comboAafter')) $('comboAafter').textContent = dComboAI.after.kwh + 'kWh';
      if ($('comboAdelta')) $('comboAdelta').textContent = '+' + fmt(cAI) + '원/월';
      if ($('comboAannual')) $('comboAannual').textContent = fmt(aAnn) + '원';
      if ($('comboKafter')) $('comboKafter').textContent = dComboKEA.after.kwh + 'kWh';
      if ($('comboKdelta')) $('comboKdelta').textContent = '+' + fmt(cKEA) + '원/월';
      if ($('comboKannual')) $('comboKannual').textContent = fmt(kAnn) + '원';
      if ($('comboAtag')) {
        var aTag = (dComboAI.crossedCliff && dComboAI.cliff)
          ? '[' + fmt(dComboAI.cliff.kwh) + 'kWh 누진 ' + (dComboAI.tierAfter === 4 ? '슈퍼유저' : dComboAI.tierAfter + '구간') + ' 돌파]'
          : (dComboAI.before.tier >= 3 ? '[이미 ' + (dComboAI.before.tier === 4 ? '4구간' : '3구간') + ']' : '[절벽까지 ' + dComboAI.remainingToCliff + 'kWh]');
        $('comboAtag').textContent = aTag;
        $('comboAtag').className = 'combo-tag' + ((dComboAI.crossedCliff && dComboAI.cliff) ? ' is-open' : '');
      }
      if ($('comboKtag')) {
        $('comboKtag').textContent = (dComboKEA.crossedCliff && dComboKEA.cliff)
          ? '[' + fmt(dComboKEA.cliff.kwh) + 'kWh 누진 ' + (dComboKEA.tierAfter === 4 ? '슈퍼유저' : dComboKEA.tierAfter + '구간') + ' 돌파]'
          : '[' + dComboKEA.tierAfter + '구간 유지 · ' + fmt(T2) + '까지 ' + dComboKEA.remainingToCliff + 'kWh]';
      }
      var sepSum = 0;
      for (var ci = 0; ci < D.combo.items.length; ci++) sepSum += T.deltaForProduct(base, D.combo.items[ci].aKwh, D.month).deltaBill;
      var cliffExtra = cAI - sepSum;
      if ($('comboGapAnnual')) $('comboGapAnnual').textContent = fmt(Math.abs(aAnn - kAnn)) + '원';
      if ($('comboGapMonth')) $('comboGapMonth').textContent = fmt(Math.abs(cAI - cKEA)) + '원';
      if ($('comboSepSum')) $('comboSepSum').textContent = fmt(sepSum) + '원/월';
      if ($('comboCliffExtra')) $('comboCliffExtra').textContent = signedWon(cliffExtra) + '원/월';
      if ($('comboCliffExtraAnnual')) $('comboCliffExtraAnnual').textContent = fmt(Math.abs(cliffExtra * 12)) + '원';
      if ($('comboGap')) $('comboGap').setAttribute('data-gap', String(Math.abs(aAnn - kAnn)));
      var maxAnn = Math.max(aAnn, kAnn, 1);
      if ($('rcAiBar')) $('rcAiBar').setAttribute('width', String(Math.round(204 * aAnn / maxAnn * 10) / 10));
      if ($('rcKeaBar')) $('rcKeaBar').setAttribute('width', String(Math.round(204 * kAnn / maxAnn * 10) / 10));
      if ($('rcAiText')) $('rcAiText').textContent = '월 +' + fmt(cAI) + '원 · 연 ' + fmt(aAnn) + '원';
      if ($('rcKeaText')) $('rcKeaText').textContent = '월 +' + fmt(cKEA) + '원 · 연 ' + fmt(kAnn) + '원';
      if ($('rcGapText')) $('rcGapText').textContent = '차이 ' + fmt(Math.abs(aAnn - kAnn)) + '원';
      if ($('rcHead')) $('rcHead').textContent = '1년 고지서 막대 비교 (' + base + 'kWh · ' + D.month + '월)';
      if ($('rcTitle')) $('rcTitle').textContent = '1년 고지서 막대 비교 — AI 추천 3종 vs KEA 효율 3종 (' + base + 'kWh · ' + D.month + '월)';
      var rcSvg = $('receiptCompareSvg');
      if (rcSvg) rcSvg.setAttribute('data-diff', String(Math.abs(aAnn - kAnn)));
    }

    // 한 줄 판정 공유 문구 갱신
    shareNow = buildShare(base, dA, dC);
    var st = $('shareText');
    if (st) { st.setAttribute('data-share', shareNow); st.textContent = shareNow; }
    var sp = $('sharePreview');
    if (sp) sp.textContent = shareNow;
    var sb = $('copyShareBtn');
    if (sb) sb.setAttribute('data-share-text', shareNow);

    var url = '/q/' + encodeURIComponent(D.slug) + '?kwh=' + kwh + '&month=' + D.month + (D.added ? '&added=' + D.added : '');
    try { history.replaceState(null, '', url); } catch (e) { /* file:// 등 */ }

    // 상위 1~5위 목록의 월 추가 청구액도 같은 식으로 다시 계산
    var items = document.querySelectorAll('.top-list li[data-top-pos]');
    for (var i = 0; i < items.length; i++) {
      var cEl = items[i].getAttribute('data-c');
      var c = parseFloat(cEl);
      if (!isFinite(c)) continue;
      var dd = T.deltaForProduct(base, c, D.month);
      var meta = items[i].querySelector('.tl-meta');
      if (meta) meta.textContent = meta.textContent.replace(/→ *[+−]?[\d,]+원\/월$|→ *계산 불가$/, '→ +' + fmt(dd.deltaBill) + '원/월');
    }
  }

  if (slider) {
    slider.addEventListener('input', render);
    slider.addEventListener('change', render);
  }

  function toast(msg) {
    var t = $('toast');
    if (!t) return;
    t.textContent = msg;
    setTimeout(function () { if (t.textContent === msg) t.textContent = ''; }, 3500);
  }

  function copyText(text, okMsg) {
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg); }, function () { fallbackCopy(text, okMsg); });
    } else fallbackCopy(text, okMsg);
  }
  function fallbackCopy(text, okMsg) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.left = '-9999px';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast(okMsg); } catch (e) { toast('복사할 수 없습니다: ' + text); }
    document.body.removeChild(ta);
  }

  var altBtn = $('copyAltBtn');
  if (altBtn) altBtn.addEventListener('click', function () {
    var model = altBtn.getAttribute('data-alt-model') || D.altModel;
    if (model) copyText(model, '대안 모델명 ' + model + ' 복사됨 — 쇼핑몰 검색창에 붙여넣어 보세요');
  });
  var linkBtn = $('copyLinkBtn');
  if (linkBtn) linkBtn.addEventListener('click', function () {
    copyText(location.href, '고지서 링크 복사됨: ' + location.href);
  });
  var shareBtn = $('copyShareBtn');
  if (shareBtn) shareBtn.addEventListener('click', function () {
    copyText(shareNow, '다음 달 고지서 공유 문장 복사됨 — ' + shareNow);
  });

  // 누적 비우기 — 저장 삭제 후 added 없는 주소으로 이동
  var clearLink = $('clearLink');
  if (clearLink) clearLink.addEventListener('click', function () { writeSaved(0); });

  // 이전에 담은 가전 이어서 합산하기(old storage → 링크) — 기본 진입의 렌더 값은 건드리지 않는다
  (function initResumeAndNav() {
    var stored = readSaved();
    var slot = $('resumeSlot');
    if (slot) {
      if (!(D.added > 0) && stored > 0) {
        slot.innerHTML = ' · <a id="resumeLink" href="/q/' + encodeURIComponent(D.slug) + '?kwh=' + D.kwh + '&month=' + D.month + '&added=' + stored + '">이전에 담은 가전(' + stored + 'kWh) 이어서 합산하기</a>';
      } else {
        slot.innerHTML = '';
      }
    }
    if (stored > 0) {
      var navLinks = document.querySelectorAll('.qnav a[href^="/q/"]');
      for (var i = 0; i < navLinks.length; i++) {
        var href = navLinks[i].getAttribute('href') || '';
        if (href.indexOf('added=') !== -1) continue;
        navLinks[i].setAttribute('href', href + (href.indexOf('?') === -1 ? '?' : '&') + 'added=' + stored);
      }
    }
  })();

  // ── v2.4 가족 전송용 종이 고지서 PNG 1장 저장 (Canvas 1080×1350) ──
  function drawReceiptPng() {
    var m = meterTargets();
    var base = m.base, dA = m.d;
    var W = 1080, H = 1350;
    var FONT_KR = '"Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif';
    var FONT_SERIF = 'Georgia, "Nanum Myeongjo", "Noto Serif KR", serif';
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var g = cv.getContext('2d');
    g.fillStyle = '#F2EEE5'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#191C1D'; g.lineWidth = 8; g.strokeRect(40, 40, W - 80, H - 80);
    g.fillStyle = '#191C1D'; g.textAlign = 'left';
    g.font = '700 64px ' + FONT_SERIF; g.fillText('한 달 뒤 고지서', 90, 150);
    g.font = '400 30px ' + FONT_KR; g.fillStyle = '#3B4042';
    g.fillText('AI 추천이 숨긴 누진세 고지서 판독기 · 출처: GenRank.com', 90, 205);
    g.fillText('측정주 ' + (D.weekStart || '') + ' · 2026년 4분기 기준 · 한국에너지공단 공시', 90, 250);
    g.beginPath(); g.moveTo(90, 285); g.lineTo(W - 90, 285); g.strokeStyle = '#191C1D'; g.lineWidth = 4; g.stroke();
    g.fillStyle = '#9E3618'; g.font = '700 48px ' + FONT_SERIF;
    g.fillText('월 추가 청구액  +' + fmt(dA.deltaBill) + '원/월', 90, 385);
    g.fillStyle = '#191C1D'; g.font = '700 40px ' + FONT_SERIF;
    g.fillText('1년 누적  +' + fmt(dA.deltaBill * 12) + '원', 90, 450);
    g.font = '400 34px ' + FONT_KR;
    g.fillText(D.topName + ' · 공시 ' + fmt2(D.c) + ' kWh/월 · GenRank 추천 1위', 90, 530);
    g.fillText('지난달 ' + fmt(dA.before.total) + '원(' + dA.before.kwh + 'kWh) → 이번 달 ' + fmt(dA.after.total) + '원(' + dA.after.kwh + 'kWh)', 90, 590);
    g.fillStyle = '#9E3618';
    g.fillText('라벨 표기 ' + fmt(dA.labelMonthlyCost) + '원보다 매달 +' + fmt(dA.hiddenGap) + '원 더 청구', 90, 650);
    for (var y = 700; y <= 980; y += 56) { g.beginPath(); g.moveTo(90, y); g.lineTo(W - 90, y); g.strokeStyle = '#C9C1AE'; g.lineWidth = 2; g.stroke(); }
    g.font = '400 31px ' + FONT_KR; g.fillStyle = '#3B4042';
    g.fillText('기본요금 ' + fmt(dA.before.baseFee) + ' → ' + fmt(dA.after.baseFee) + '원 · 전력량요금 ' + fmt(dA.before.energyFee) + ' → ' + fmt(dA.after.energyFee) + '원', 90, 745);
    g.fillText('기후환경요금 +' + fmt(dA.after.climateFee - dA.before.climateFee) + '원 · 연료비조정 +' + fmt(dA.after.fuelFee - dA.before.fuelFee) + '원', 90, 801);
    g.fillText('부가가치세 +' + fmt(dA.after.vat - dA.before.vat) + '원 · 전력산업기반기금 +' + fmt(dA.after.fund - dA.before.fund) + '원', 90, 857);
    g.save();
    g.translate(700, 1070); g.rotate(-0.13);
    g.strokeStyle = '#C94A26'; g.lineWidth = 10; g.strokeRect(-310, -88, 620, 176);
    g.fillStyle = '#C94A26'; g.textAlign = 'center';
    g.font = '700 76px ' + FONT_SERIF;
    g.fillText((dA.crossedCliff && dA.cliff) ? (dA.cliff.kwh + 'kWh 돌파') : (dA.cliff ? (dA.cliff.kwh + '까지 ' + dA.remainingToCliff + 'kWh') : '최고 구간'), 0, 5);
    g.font = '700 40px ' + FONT_KR;
    g.fillText(dA.crossedCliff ? ('3구간 +' + fmt(dA.deltaBill) + '원/월') : ('+' + fmt(dA.deltaBill) + '원/월'), 0, 62);
    g.restore();
    g.textAlign = 'left'; g.fillStyle = '#565C60'; g.font = '400 23px ' + FONT_KR;
    g.fillText('GenRank.com ' + (D.weekStart || '') + ' 측정주 · 한전 주택용(저압) 2026 Q4 · KEA 4,650모델', 90, 1252);
    g.fillText('GenRank.com 공식 발표·보증 아님 · 순위·브랜드를 평가·보증하지 않습니다.', 90, 1292);
    return cv;
  }
  if (sharePngBtn) sharePngBtn.addEventListener('click', function () {
    try {
      var cv = drawReceiptPng();
      var name = '한달뒤고지서_' + (slider ? slider.value : D.kwh) + 'kWh.png';
      document.body.setAttribute('data-png-ready', '1');
      function saveUrl(href, revoke) {
        var a = document.createElement('a'); a.href = href; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a);
        if (revoke) setTimeout(function () { URL.revokeObjectURL(href); }, 4000);
        toast('종이 고지서 PNG 저장 — ' + name);
      }
      if (cv.toBlob) cv.toBlob(function (blob) { if (blob) saveUrl(URL.createObjectURL(blob), true); }, 'image/png');
      else saveUrl(cv.toDataURL('image/png'), false);
    } catch (e) { toast('이 브라우저에서는 PNG 저장을 지원하지 않습니다'); }
  });

  // ── v2.5 폰으로 바로 공유 (Web Share API · 카톡·문자) — 없으면 공유 문장 복사 ──
  var nativeShareBtn = $('nativeShareBtn');
  if (nativeShareBtn) nativeShareBtn.addEventListener('click', function () {
    var text = shareNow + ' ' + location.href;
    if (navigator.share) {
      try {
        var cv = drawReceiptPng();
        var name = '한달뒤고지서_' + (slider ? slider.value : D.kwh) + 'kWh.png';
        if (cv.toBlob) {
          cv.toBlob(function (blob) {
            var file = null;
            try { if (blob && window.File) file = new File([blob], name, { type: 'image/png' }); } catch (e) { file = null; }
            var data = { title: '한 달 뒤 고지서', text: shareNow, url: location.href };
            if (file && navigator.canShare && navigator.canShare({ files: [file] })) data.files = [file];
            navigator.share(data).then(function () { toast('고지서를 공유했습니다'); }, function () { /* 취소 */ });
          }, 'image/png');
          return;
        }
      } catch (e) { /* Web Share 실패 시 텍스트 공유로 폴백 */ }
      navigator.share({ title: '한 달 뒤 고지서', text: shareNow, url: location.href }).catch(function () {});
      return;
    }
    copyText(text, '이 브라우저는 폰 공유를 지원하지 않아 공유 문장을 복사했습니다');
  });

  // 첫 페이지 값은 서버가 그린 것과 같은 식으로 한 번 맞춰 둔다 (숫자 어긋남 방지)
  if (slider) { render(); updateVisit(); updateCand(meterTargets().d); }
})();
