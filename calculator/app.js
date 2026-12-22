/* 자취 가전·꿀템 본전 계산기 */
(function () {
  'use strict';

  var WPM = 4.345; // 1개월 평균 주 수 (365 ÷ 12 ÷ 7)
  var STORE_KEY = 'wonjin_calc_v1';
  var FIELD_KEYS = ['price', 'monthly', 'altCost', 'perWeek'];

  var PRESETS = {
    dryer: {
      label: '건조기 vs 코인빨래방',
      emoji: '🧺',
      desc: '건조기 구매가·전기료를 코인빨래방 건조 1회 비용과 비교해요.',
      altName: '코인빨래방',
      fields: {
        price:   { label: '건조기 구매가 (설치비 포함)', sub: '배송·설치비까지 합쳐서', unit: '원', def: 799000, step: 10000 },
        monthly: { label: '월 전기료·유지비', sub: '고지서 기준 월평균', unit: '원', def: 6000, step: 1000 },
        altCost: { label: '코인빨래방 건조 1회', sub: '1회 건조 요금', unit: '원', def: 3000, step: 500 },
        perWeek: { label: '주간 사용 횟수', sub: '1주에 빨래 마르는 횟수', unit: '회', def: 3, step: 0.5 }
      },
      partnerNote: '건조기·빨래방과 함께 비교해 보기 좋은 세탁·건조 소모품입니다.',
      recs: [
        { tag: '세제', name: '액츠 멀티 솔루션 실내건조 캡슐세제 50개입', note: '실내건조 코스용 캡슐세제', url: 'https://link.coupang.com/a/jEAeuZaVxc' },
        { tag: '관리용품', name: '필립스 보풀제거기 GC-026 블루', note: '건조 후 옷감 보풀 정리용', url: 'https://link.coupang.com/a/jFgfbhnzRk' }
      ]
    },
    water: {
      label: '정수기 vs 생수',
      emoji: '💧',
      desc: '정수기 렌탈료·초기비용을 생수 구매비와 비교해요.',
      altName: '생수 구매',
      fields: {
        price:   { label: '정수기 설치·초기비용', sub: '설치비가 없으면 0원', unit: '원', def: 0, step: 10000 },
        monthly: { label: '월 렌탈료·유지비', sub: '약정서 기준 월 금액', unit: '원', def: 29900, step: 1000 },
        altCost: { label: '생수 2L 1병 가격', sub: '평소 사는 생수 기준', unit: '원', def: 1100, step: 100 },
        perWeek: { label: '주당 생수 소비량', sub: '2L 병 기준', unit: '병', def: 7, step: 1 }
      },
      partnerNote: '생수 구매 단가를 비교할 때 참고할 수 있는 대용량 생수 검색 결과입니다.',
      recs: [
        { tag: '생수', name: '생수 2L 12병 묶음 찾기', note: '쿠팡 생수 검색 결과로 이동', url: 'https://link.coupang.com/a/jGby96VIke' }
      ]
    },
    airfryer: {
      label: '에어프라이어 vs 배달·외식',
      emoji: '🍟',
      desc: '에어프라이어 구매가·전기료를 배달·외식 대신 아끼는 금액과 비교해요.',
      altName: '배달·외식',
      fields: {
        price:   { label: '에어프라이어 구매가', sub: '배송비 포함', unit: '원', def: 89000, step: 5000 },
        monthly: { label: '월 전기료·유지비', sub: '월평균 전기료', unit: '원', def: 2500, step: 500 },
        altCost: { label: '배달·외식 대신 아끼는 금액 (1회)', sub: '배달 1번과 집밥의 차이', unit: '원', def: 9000, step: 1000 },
        perWeek: { label: '주간 사용 횟수', sub: '1주에 에어프라이어 쓰는 횟수', unit: '회', def: 2, step: 1 }
      },
      partnerNote: '에어프라이어와 함께 쓰기 좋은 주방 소모품 검색 결과입니다.',
      recs: [
        { tag: '주방 소모품', name: '에어프라이어 종이호일 찾기', note: '쿠팡 종이호일 검색 결과로 이동', url: 'https://link.coupang.com/a/jGbzSaUf6q' }
      ]
    },
    dehumidifier: {
      label: '제습기 vs 제습제',
      emoji: '💨',
      desc: '제습기 구매가·전기료를 제습제 구매비와 비교해요.',
      altName: '제습제',
      fields: {
        price:   { label: '제습기 구매가', sub: '배송비 포함', unit: '원', def: 249000, step: 10000 },
        monthly: { label: '월 전기료', sub: '사용하는 계절 기준', unit: '원', def: 6000, step: 1000 },
        altCost: { label: '제습제 1개 가격', sub: '교체용 제습제 1개', unit: '원', def: 2000, step: 100 },
        perWeek: { label: '주간 제습제 개수', sub: '1주에 쓰는 제습제 개수', unit: '개', def: 2, step: 0.5 }
      },
      partnerNote: '제습기·제습제 비교와 함께 참고할 수 있는 제습 소모품 검색 결과입니다.',
      recs: [
        { tag: '제습 소모품', name: '제습제·습기제거제 찾기', note: '쿠팡 제습제 검색 결과로 이동', url: 'https://link.coupang.com/a/jGbBNZTWmW' }
      ]
    },
    kettle: {
      label: '전기포트 vs 편의점 커피',
      emoji: '☕',
      desc: '전기포트 구매가·전기료를 편의점·카페 커피 값과 비교해요.',
      altName: '편의점 커피',
      fields: {
        price:   { label: '전기포트 구매가', sub: '배송비 포함', unit: '원', def: 29900, step: 1000 },
        monthly: { label: '월 전기료·유지비', sub: '월평균 전기료', unit: '원', def: 1200, step: 100 },
        altCost: { label: '커피 한 잔 대신 아끼는 금액', sub: '편의점·카페 평균', unit: '원', def: 2500, step: 100 },
        perWeek: { label: '주간 이용 횟수', sub: '1주에 커피·차를 우려 마시는 횟수', unit: '회', def: 5, step: 1 }
      },
      partnerNote: '전기포트 관리와 함께 참고할 수 있는 세척 소모품 검색 결과입니다.',
      recs: [
        { tag: '세척 소모품', name: '구연산 찾기', note: '전기포트 물때·스케일 제거용', url: 'https://link.coupang.com/a/jGbDvMwkai' }
      ]
    }
  };

  // ---------- 상태 ----------
  var state = {};
  Object.keys(PRESETS).forEach(function (id) {
    state[id] = {};
    FIELD_KEYS.forEach(function (k) { state[id][k] = PRESETS[id].fields[k].def; });
  });

  var currentId = 'dryer';
  var presetIds = Object.keys(PRESETS);

  try {
    var saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      presetIds.forEach(function (id) {
        if (!saved[id] || typeof saved[id] !== 'object') return;
        FIELD_KEYS.forEach(function (k) {
          var v = Number(saved[id][k]);
          if (Number.isFinite(v) && v >= 0) state[id][k] = v;
        });
      });
      if (typeof saved.currentId === 'string' && PRESETS[saved.currentId]) currentId = saved.currentId;
    }
  } catch (e) { /* 저장소를 못 읽어도 계산은 그대로 동작 */ }

  // URL 파라미터 (?p=water&price=0&monthly=29900&alt=1100&pw=7)
  var q = new URLSearchParams(location.search);
  var qp = q.get('p');
  if (qp && PRESETS[qp]) currentId = qp;
  (function applyQuery() {
    var map = { price: 'price', monthly: 'monthly', alt: 'altCost', pw: 'perWeek' };
    Object.keys(map).forEach(function (key) {
      if (!q.has(key)) return;
      var v = Number(q.get(key));
      if (Number.isFinite(v) && v >= 0) state[currentId][map[key]] = v;
    });
  })();

  // ---------- DOM ----------
  var $ = function (id) { return document.getElementById(id); };
  var presetBar = $('presetBar');
  var fieldsEl = $('fields');
  var presetTitle = $('presetTitle');
  var presetDesc = $('presetDesc');
  var resBadge = $('resBadge');
  var resTitle = $('resTitle');
  var resSubtitle = $('resSubtitle');
  var statPerUse = $('statPerUse');
  var statMonthlyUses = $('statMonthlyUses');
  var statAfter1y = $('statAfter1y');
  var barsEl = $('bars');
  var shareTextEl = $('shareText');
  var partnerSub = $('partnerSub');
  var partnerList = $('partnerList');
  var toastEl = $('toast');

  // ---------- 숫자·기간 포맷 ----------
  function fmtWon(n) {
    var r = Math.round(Math.abs(n));
    return (n < 0 ? '-' : '') + r.toLocaleString('ko-KR') + '원';
  }
  function fmtSignedWon(n) {
    var r = Math.round(n);
    return (r > 0 ? '+' : '') + r.toLocaleString('ko-KR') + '원';
  }
  function trimNum(n) {
    if (!Number.isFinite(n)) return '0';
    return Math.abs(n - Math.round(n)) < 0.001 ? String(Math.round(n)) : n.toFixed(1);
  }
  function fmtDuration(months) {
    if (months < 1) {
      var w = months * WPM;
      return '약 ' + (w < 10 ? w.toFixed(1) : Math.round(w)) + '주';
    }
    if (months < 11.5) return '약 ' + months.toFixed(1) + '개월';
    var y = Math.floor(months / 12);
    var m = Math.round(months - y * 12);
    if (m === 12) { y += 1; m = 0; }
    return m === 0 ? '약 ' + y + '년' : '약 ' + y + '년 ' + m + '개월';
  }

  // ---------- 계산 ----------
  function compute(id) {
    var P = state[id];
    var perMonth = P.perWeek * WPM;
    var monthlyAlt = P.altCost * perMonth;
    var monthlyNet = monthlyAlt - P.monthly;
    var perUse = perMonth > 0 ? P.altCost - P.monthly / perMonth : 0;
    var net = function (T) { return monthlyAlt * T - (P.price + P.monthly * T); };
    var invalid = !(P.altCost > 0) || !(P.perWeek > 0);
    var never = !invalid && monthlyNet <= 0;
    var immediate = !invalid && !never && P.price <= 0;
    var months = (!invalid && !never && P.price > 0) ? P.price / monthlyNet : 0;
    var uses = months > 0 ? Math.ceil(months * perMonth) : 0;
    return {
      perMonth: perMonth, monthlyAlt: monthlyAlt, monthlyNet: monthlyNet,
      perUse: perUse, net: net, invalid: invalid, never: never,
      immediate: immediate, months: months, uses: uses
    };
  }

  function shareBaseUrl() {
    return location.href.split('#')[0].split('?')[0];
  }
  function shareUrl() {
    var s = state[currentId];
    var params = new URLSearchParams();
    params.set('p', currentId);
    params.set('price', String(s.price));
    params.set('monthly', String(s.monthly));
    params.set('alt', String(s.altCost));
    params.set('pw', String(s.perWeek));
    return shareBaseUrl() + '?' + params.toString();
  }

  function buildShareText(res) {
    var p = PRESETS[currentId];
    var s = state[currentId];
    var lines = ['[자취 본전 계산기] ' + p.label];
    if (res.invalid) {
      lines.push('값을 입력하면 본전이 계산돼요.');
    } else if (res.never) {
      lines.push('이 조건에선 대안보다 매달 ' + fmtWon(-res.monthlyNet) + ' 더 나가요.');
    } else if (res.immediate) {
      lines.push('초기 구매비 없이 첫 달부터 매달 ' + fmtWon(res.monthlyNet) + ' 아껴요!');
    } else {
      lines.push(fmtWon(s.price) + ' + 월 ' + fmtWon(s.monthly) + ' → 주 ' + trimNum(s.perWeek) + '회 기준 '
        + fmtDuration(res.months) + ' (' + res.uses.toLocaleString('ko-KR') + '회) 쓰면 본전!');
      lines.push('1년 뒤 ' + fmtSignedWon(res.net(12)) + ' · 3년 뒤 ' + fmtSignedWon(res.net(36)));
    }
    lines.push('내 조건으로 계산: ' + shareUrl());
    return lines.join('\n');
  }

  // ---------- 렌더 ----------
  function renderPresetBar() {
    presetBar.innerHTML = presetIds.map(function (id) {
      var p = PRESETS[id];
      return '<button type="button" class="preset-chip" role="tab" aria-selected="' + (id === currentId ? 'true' : 'false')
        + '" data-preset="' + id + '"><span class="em" aria-hidden="true">' + p.emoji + '</span>' + p.label + '</button>';
    }).join('');
    Array.prototype.forEach.call(presetBar.querySelectorAll('.preset-chip'), function (btn) {
      btn.addEventListener('click', function () {
        switchPreset(btn.getAttribute('data-preset'));
      });
    });
  }

  function renderFields() {
    var p = PRESETS[currentId];
    fieldsEl.innerHTML = FIELD_KEYS.map(function (k) {
      var f = p.fields[k];
      var inputMode = k === 'perWeek' ? 'decimal' : 'numeric';
      return '<div class="field">'
        + '<label for="f-' + k + '">' + f.label + '<span class="sub">' + f.sub + '</span></label>'
        + '<span class="input-wrap"><input id="f-' + k + '" name="' + k + '" type="number" inputmode="' + inputMode
        + '" min="0" step="' + f.step + '" value="' + state[currentId][k] + '" aria-label="' + f.label + '">'
        + '<span class="unit">' + f.unit + '</span></span>'
        + '</div>';
    }).join('');
    FIELD_KEYS.forEach(function (k) {
      $('f-' + k).addEventListener('input', function (e) {
        var v = e.target.value === '' ? 0 : Number(e.target.value);
        state[currentId][k] = Number.isFinite(v) && v >= 0 ? v : 0;
        saveState();
        update();
      });
    });
  }

  function renderPartner() {
    var p = PRESETS[currentId];
    partnerSub.textContent = p.partnerNote;
    partnerList.innerHTML = p.recs.map(function (r) {
      return '<a class="rec" href="' + r.url + '" target="_blank" rel="noopener noreferrer nofollow sponsored">'
        + '<span class="rec-top"><span class="coupang-tag">쿠팡 파트너스</span>' + r.tag + '</span>'
        + '<span class="rec-name">' + r.name + '</span>'
        + '<span class="rec-note">' + r.note + '</span>'
        + '</a>';
    }).join('');
  }

  function saveState() {
    try {
      state.currentId = currentId;
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
      delete state.currentId;
    } catch (e) { /* 무시 */ }
  }

  function syncUrl() {
    try {
      history.replaceState(null, '', shareUrl());
    } catch (e) { /* 무시 */ }
  }

  function update() {
    var res = compute(currentId);
    var s = state[currentId];

    if (res.invalid) {
      resBadge.textContent = '입력 필요';
      resTitle.className = 'res-title never';
      resTitle.textContent = '값을 입력해 주세요';
      resSubtitle.textContent = '대안 비용과 사용 횟수를 0보다 크게 넣으면 본전을 계산해 드려요.';
    } else if (res.never) {
      resBadge.textContent = '계산 결과';
      resTitle.className = 'res-title never';
      resTitle.textContent = '본전이 안 나와요';
      resSubtitle.innerHTML = '이 조건에선 대안보다 매달 <b>' + fmtWon(-res.monthlyNet) + '</b> 더 들어요. 사용 횟수나 대안 비용을 바꿔 보세요.';
    } else if (res.immediate) {
      resBadge.textContent = '계산 결과';
      resTitle.className = 'res-title';
      resTitle.textContent = '첫 달부터 이득!';
      resSubtitle.innerHTML = '초기 구매비 없이 매달 <b>' + fmtWon(res.monthlyNet) + '</b> 아껴요 · 월 ' + trimNum(res.perMonth) + '회 기준';
    } else {
      resBadge.textContent = '본전까지';
      resTitle.className = 'res-title';
      resTitle.textContent = fmtDuration(res.months);
      resSubtitle.innerHTML = '주 ' + trimNum(s.perWeek) + '회 사용 기준 · 약 <b>' + res.uses.toLocaleString('ko-KR') + '회</b> 쓰면 본전';
    }

    if (res.invalid) {
      statPerUse.textContent = '—';
      statMonthlyUses.textContent = '—';
      statAfter1y.textContent = '—';
      statAfter1y.className = '';
    } else {
      statPerUse.textContent = fmtSignedWon(res.perUse);
      statPerUse.className = res.perUse < 0 ? 'neg' : '';
      statMonthlyUses.textContent = res.perMonth.toFixed(1) + '회';
      var n12 = res.net(12);
      statAfter1y.textContent = fmtSignedWon(n12);
      statAfter1y.className = n12 < 0 ? 'neg' : '';
    }

    var bands = [[12, '1년'], [24, '2년'], [36, '3년']];
    var vals = bands.map(function (b) { return { label: b[1], v: res.invalid ? 0 : res.net(b[0]) }; });
    var maxAbs = Math.max.apply(null, vals.map(function (x) { return Math.abs(x.v); }).concat([1]));
    barsEl.innerHTML = vals.map(function (x) {
      var w = Math.max(3, Math.round((Math.abs(x.v) / maxAbs) * 100));
      var cls = x.v < 0 ? 'neg' : '';
      return '<div class="bar-row"><span class="yr">' + x.label + '</span>'
        + '<span class="bar-track"><i class="bar-fill ' + cls + '" style="display:block;width:' + w + '%"></i></span>'
        + '<span class="amt ' + cls + '">' + (res.invalid ? '—' : fmtSignedWon(x.v)) + '</span></div>';
    }).join('');

    shareTextEl.textContent = buildShareText(res);
    syncUrl();
  }

  function switchPreset(id) {
    if (!PRESETS[id] || id === currentId) return;
    currentId = id;
    saveState();
    renderPresetBar();
    presetTitle.textContent = PRESETS[currentId].label;
    presetDesc.textContent = PRESETS[currentId].desc;
    renderFields();
    renderPartner();
    update();
  }

  // ---------- 복사·공유 ----------
  var toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  $('btnCopy').addEventListener('click', function () {
    copyText(shareTextEl.textContent).then(function (ok) {
      toast(ok ? '요약을 복사했어요' : '복사가 안 됐어요. 요약을 길게 눌러 직접 복사해 주세요.');
    });
  });

  $('btnShare').addEventListener('click', function () {
    var text = shareTextEl.textContent;
    if (navigator.share) {
      navigator.share({ title: '자취 본전 계산기', text: text }).catch(function () { /* 사용자가 취소한 경우 무시 */ });
    } else {
      copyText(text).then(function (ok) {
        toast(ok ? '공유 기능이 없는 브라우저라 요약을 복사했어요' : '요약을 복사하지 못했어요');
      });
    }
  });

  $('btnReset').addEventListener('click', function () {
    var p = PRESETS[currentId];
    FIELD_KEYS.forEach(function (k) { state[currentId][k] = p.fields[k].def; });
    saveState();
    renderFields();
    update();
    toast('기본값으로 되돌렸어요');
  });

  // ---------- 시작 ----------
  presetTitle.textContent = PRESETS[currentId].label;
  presetDesc.textContent = PRESETS[currentId].desc;
  renderPresetBar();
  renderFields();
  renderPartner();
  update();
  saveState();
})();
