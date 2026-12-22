/* 한 달 뒤 고지서 — 브라우저 계산 (lib/kepco_tariff.js 와 같은 식) · v2.1 */
(function () {
  'use strict';
  var el = document.getElementById('page-data');
  if (!el || !window.KepcoTariff) return;
  var D = JSON.parse(el.textContent);
  var T = window.KepcoTariff;
  var $ = function (id) { return document.getElementById(id); };
  var slider = $('kwh');
  var fmt = function (n) { return Math.round(Number(n) || 0).toLocaleString('en-US'); };
  var fmt2 = function (n) { return Number(n).toFixed(2); };
  var pct1 = function (n) { return Number(n).toFixed(1); };
  var shareNow = D.shareText || '';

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
      if (dA.crossedCliff && dA.cliff) threshold = dA.cliff.kwh + 'kWh 문턱을 넘어';
      else if (dA.cliff) threshold = dA.cliff.kwh + 'kWh 문턱까지 ' + dA.remainingToCliff + 'kWh 남은 채';
      else threshold = '최고 구간에서';
      var diff = dC ? Math.abs(dA.deltaBill - dC.deltaBill) * 12 : 0;
      return '우리 집 ' + base + 'kWh 기준, AI 1위 ' + H.brand + ' ' + H.itemKo + ' 평균(' + fmt2(H.aKwh) + 'kWh)은 ' + threshold + ' 미언급 최저 모델(' + fmt2(H.cKwh) + 'kWh)과 1년 ' + fmt(diff) + '원 차이';
    }
    if (H.variant === 'air_purifier') {
      return '우리 집 ' + base + 'kWh 기준, AI 추천 1위 ' + H.brand + '의 최근 1등급 최저 모델(' + fmt2(H.g1Kwh) + 'kWh)이 자사 평균(' + fmt2(H.aKwh) + 'kWh)보다 전력을 ' + pct1(H.pctMore) + '% 더 씀';
    }
    if (H.variant === 'vacuum') {
      var diff2 = dC ? Math.abs(dA.deltaBill - dC.deltaBill) * 12 : 0;
      return '우리 집 ' + base + 'kWh 기준, AI 1위 ' + H.brand + ' 청소기 평균(' + fmt2(H.aKwh) + 'kWh)은 공시 최저 모델(' + H.cModel + ', ' + fmt2(H.cKwh) + 'kWh)과 1년 ' + fmt(diff2) + '원 차이 — 공시 ' + H.modelCount + '개 모델 중 1등급은 ' + H.grade1Count + '개';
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

  function render() {
    var kwh = parseInt(slider.value, 10);
    if (!isFinite(kwh)) kwh = D.kwh;
    var base = kwh + (D.added || 0);
    var dA = T.deltaForProduct(base, D.c, D.month);
    var dB = D.bKwh != null ? T.deltaForProduct(base, D.bKwh, D.month) : null;
    var dC = D.cKwh != null ? T.deltaForProduct(base, D.cKwh, D.month) : null;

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

  // 첫 페이지 값은 서버가 그린 것과 같은 식으로 한 번 맞춰 둔다 (숫자 어긋남 방지)
  if (slider) render();
})();
