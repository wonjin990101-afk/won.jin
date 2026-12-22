/* 한 달 뒤 고지서 — 브라우저 계산 (lib/kepco_tariff.js 와 같은 식) */
(function () {
  'use strict';
  var el = document.getElementById('page-data');
  if (!el || !window.KepcoTariff) return;
  var D = JSON.parse(el.textContent);
  var T = window.KepcoTariff;
  var $ = function (id) { return document.getElementById(id); };
  var slider = $('kwh');
  var fmt = function (n) { return Math.round(Number(n) || 0).toLocaleString('en-US'); };
  var lastH1 = '';

  function cliffNote(before) {
    if (before.tier === 1) return '*' + before.t1 + 'kWh 초과 시 기본요금 +690원 &amp; 단가 214.6원(세후 약 258원) 구간 진입';
    if (before.tier === 2) return '*' + before.t2 + 'kWh 초과 시 기본요금 +5,700원 &amp; 단가 307.3원(세후 약 363원) 구간 진입';
    if (before.tier === 3 && before.isSuperMonth) return '*1,000kWh 초과 시 슈퍼유저 736.2원/kWh(세후 약 847원) 구간 진입';
    return '*현재 3구간(307.3원/kWh) — 이 계절(3~6·9~11월)은 1,000kWh 초과분에도 슈퍼유저 단가가 붙지 않습니다';
  }

  function buildH1(base, d) {
    var name = D.topName;
    if (d.crossedCliff && d.cliff) return 'AI가 1위로 추천한 ' + name + ', 우리 집 ' + base + 'kWh에선 ' + d.cliff.kwh + 'kWh 문턱을 넘어 한 달에 ' + fmt(d.deltaBill) + '원 더 나옵니다';
    if (d.cliff) return 'AI가 1위로 추천한 ' + name + ', 우리 집 ' + base + 'kWh에선 한 달에 ' + fmt(d.deltaBill) + '원 더 나오며 ' + d.cliff.kwh + 'kWh 문턱까지 ' + d.remainingToCliff + 'kWh 남습니다';
    return 'AI가 1위로 추천한 ' + name + ', 우리 집 ' + base + 'kWh에선 한 달에 ' + fmt(d.deltaBill) + '원 더 나옵니다';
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

  function render() {
    var kwh = parseInt(slider.value, 10);
    if (!isFinite(kwh)) kwh = D.kwh;
    var base = kwh + (D.added || 0);
    var d = T.deltaForProduct(base, D.c, D.month);

    $('h1').textContent = buildH1(base, d);
    $('billNow').textContent = fmt(d.before.total) + '원';
    $('kwhNow').textContent = String(base);
    $('deltaVal').textContent = '+' + fmt(d.deltaBill) + '원/월';
    var tag = $('cliffTag');
    if (d.crossedCliff && d.cliff) {
      tag.textContent = '[' + d.cliff.kwh + 'kWh 누진 ' + (d.tierAfter === 4 ? '슈퍼유저' : d.tierAfter + '구간') + ' 돌파]';
      tag.classList.add('is-open');
    } else if (d.cliff) {
      tag.textContent = '[' + d.cliff.kwh + 'kWh 문턱까지 ' + d.remainingToCliff + 'kWh]';
      tag.classList.remove('is-open');
    } else {
      tag.textContent = '[최고 구간]';
      tag.classList.remove('is-open');
    }
    if ($('gapVal')) $('gapVal').textContent = (d.hiddenGap >= 0 ? '+' : '−') + fmt(Math.abs(d.hiddenGap)) + '원';
    if ($('labelCost')) $('labelCost').textContent = fmt(d.labelMonthlyCost) + '원';
    if ($('breakdown')) $('breakdown').innerHTML = breakdownHtml(d);
    if ($('cliffNote')) $('cliffNote').innerHTML = cliffNote(d.before);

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
    lastH1 = $('h1').textContent;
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
    if (model) copyText(model, '1등급 대안 모델명 ' + model + ' 복사됨 — 쇼핑몰 검색창에 붙여넣어 보세요');
  });
  var linkBtn = $('copyLinkBtn');
  if (linkBtn) linkBtn.addEventListener('click', function () {
    copyText(location.href, '고지서 링크 복사됨: ' + location.href);
  });

  // 첫 페이지 값은 서버가 그린 것과 같은 식으로 한 번 맞춰 둔다 (숫자 어긋남 방지)
  if (slider) render();
})();
