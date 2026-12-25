/*!
 * lib/kepco_tariff.js — 한전 주택용(저압) 전기요금 누진 계산 엔진 (2026년 4분기 기준)
 *
 * 출처: 한국전력공사 전기요금표(주택용 저압) · 2026 Q4 연료비조정단가 +5.0원/kWh (2026-09-21 발표)
 *   - 기본요금 910원(≤200kWh) · 1,600원(201~400) · 7,300원(>400)
 *     (7~8월 하계는 구간 300/450kWh로 완화: 기본요금 910/1,600/7,300 동일, 구간 경계만 이동)
 *   - 전력량요금 120.0 / 214.6 / 307.3 원/kWh
 *   - 7·8·12·1·2월 1,000kWh 초과분은 슈퍼유저 736.2원/kWh (1~6월·9~11월은 미적용)
 *   - 기후환경요금 9.0원/kWh · 연료비조정요금 +5.0원/kWh (2026 Q4)
 *   - 부가가치세 10% · 전력산업기반기금 2.7%(2025.7~)
 *   - 원 단위: 전기요금계=floor, 부가세=round, 기금=10원 미만 버림, 최종=10원 미만 버림
 *
 * 검증값: 350kWh(12월)=70,640원 · 400→401kWh +6,780원 · 200→201kWh +1,040원 · 7~8월 450→451kWh +6,790원
 * UMD: 브라우저에서는 window.KepcoTariff, Node 에서는 require('./lib/kepco_tariff.js')
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.KepcoTariff = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var TARIFF = {
    quarter: '2026년 4분기 기준',
    quarterShort: '2026 Q4',
    baseTable: [910, 1600, 7300],
    rateTable: [120.0, 214.6, 307.3],
    superRate: 736.2,
    superThreshold: 1000,
    climateRate: 9.0,
    fuelRate: 5.0,
    vatRate: 0.10,
    fundRate: 0.027,
    tiersNormal: [200, 400],
    tiersSummer: [300, 450],
    superMonths: [7, 8, 12, 1, 2],
    summerMonths: [7, 8],
    // 세금 포함 한계 실단가 = (전력량요금 + 기후환경 9 + 연료비조정 5) × 1.1 × 1.027
    effectiveRates: [151.4, 258.3, 363.0],
    labelRate: 160
  };

  function isSummerMonth(month) { return month === 7 || month === 8; }
  function isSuperMonth(month) { return month === 7 || month === 8 || month === 12 || month === 1 || month === 2; }
  function clampMonth(month) {
    var m = parseInt(month, 10);
    if (!isFinite(m) || m < 1 || m > 12) return 12;
    return m;
  }

  function calcKepcoBill(kwh, month) {
    if (month === undefined || month === null || month === '') month = 12;
    month = clampMonth(month);
    var k = Math.max(0, Math.round(Number(kwh) || 0));
    var isSummer = isSummerMonth(month);
    var superMonth = isSuperMonth(month);
    var tiers = isSummer ? TARIFF.tiersSummer : TARIFF.tiersNormal;
    var t1 = tiers[0], t2 = tiers[1];
    var baseFee = k <= t1 ? TARIFF.baseTable[0] : (k <= t2 ? TARIFF.baseTable[1] : TARIFF.baseTable[2]);
    var e1 = Math.min(k, t1) * TARIFF.rateTable[0];
    var e2 = Math.max(0, Math.min(k, t2) - t1) * TARIFF.rateTable[1];
    var e3 = 0;
    if (k > t2) {
      e3 = (superMonth && k > TARIFF.superThreshold)
        ? (TARIFF.superThreshold - t2) * TARIFF.rateTable[2] + (k - TARIFF.superThreshold) * TARIFF.superRate
        : (k - t2) * TARIFF.rateTable[2];
    }
    var climate = k * TARIFF.climateRate;
    var fuel = k * TARIFF.fuelRate;
    var subtotal = Math.floor(baseFee + e1 + e2 + e3 + climate + fuel);
    var vat = Math.round(subtotal * TARIFF.vatRate);
    var fund = Math.floor((subtotal * TARIFF.fundRate) / 10) * 10;
    var total = Math.floor((subtotal + vat + fund) / 10) * 10;
    var tier = k <= t1 ? 1 : (k <= t2 ? 2 : (superMonth && k > TARIFF.superThreshold ? 4 : 3));
    return {
      kwh: k, month: month, isSummer: isSummer, isSuperMonth: superMonth,
      tariffQuarter: TARIFF.quarter, total: total, baseFee: baseFee,
      energyFee: Math.round((e1 + e2 + e3) * 100) / 100, climateFee: climate, fuelFee: fuel,
      subtotal: subtotal, vat: vat, fund: fund, tier: tier, t1: t1, t2: t2
    };
  }

  // 지금 사용량에서 다음 1kWh를 더 쓸 때 늘어나는 금액(원) = 실제 계산 차액
  function marginalCost(kwh, month) {
    var a = calcKepcoBill(kwh, month);
    var b = calcKepcoBill(kwh + 1, month);
    return b.total - a.total;
  }

  // 세금 포함 한계 실단가(이론값) = (전력량요금 + 기후환경 9 + 연료비조정 5) × 1.1 × 1.027
  function effectiveRate(kwh, month) {
    if (month === undefined || month === null || month === '') month = 12;
    month = clampMonth(month);
    var k = Math.max(0, Math.round(Number(kwh) || 0));
    var tiers = isSummerMonth(month) ? TARIFF.tiersSummer : TARIFF.tiersNormal;
    var r;
    if (k <= tiers[0]) r = TARIFF.rateTable[0];
    else if (k <= tiers[1]) r = TARIFF.rateTable[1];
    else if (isSuperMonth(month) && k >= TARIFF.superThreshold) r = TARIFF.superRate;
    else r = TARIFF.rateTable[2];
    return Math.round((r + TARIFF.climateRate + TARIFF.fuelRate) * (1 + TARIFF.vatRate) * (1 + TARIFF.fundRate) * 10) / 10;
  }

  // 현재 구간에서 다음 누진 경계까지 남은 kWh (경계: 200/400 또는 300/450, 3구간이면 1,000 슈퍼유저)
  function nextCliff(kwh, month) {
    var b = calcKepcoBill(kwh, month);
    if (b.tier === 1) return { kwh: b.t1, label: b.t1 + 'kWh', kind: 'tier' };
    if (b.tier === 2) return { kwh: b.t2, label: b.t2 + 'kWh', kind: 'tier' };
    if (b.tier === 3 && b.isSuperMonth) return { kwh: TARIFF.superThreshold, label: '1,000kWh', kind: 'super' };
    return null;
  }

  // 제품(월간 소비전력 c kWh)을 추가로 쓸 때의 고지서 변동
  function deltaForProduct(baseKwh, c, month) {
    if (month === undefined || month === null || month === '') month = 12;
    var before = calcKepcoBill(baseKwh, month);
    var after = calcKepcoBill(Number(baseKwh) + Number(c), month);
    var deltaBill = after.total - before.total;
    var labelMonthlyCost = Math.round((Number(c) * TARIFF.labelRate) / 10) * 10;
    var hiddenGap = deltaBill - labelMonthlyCost;
    var crossedCliff = before.tier < after.tier;
    var cliff = nextCliff(baseKwh, month);
    // 제품을 더한 뒤(after.kwh) 기준으로 다음 문턱까지 남은 kWh
    var remaining = cliff ? Math.max(0, Math.ceil(cliff.kwh - after.kwh)) : 0;
    return {
      before: before, after: after, deltaBill: deltaBill,
      labelMonthlyCost: labelMonthlyCost, hiddenGap: hiddenGap,
      crossedCliff: crossedCliff, cliff: cliff, remainingToCliff: remaining,
      tierBefore: before.tier, tierAfter: after.tier
    };
  }

  function won(n) { return Math.round(Number(n) || 0).toLocaleString('en-US'); }

  // 지난달 고지서 금액(원) → 사용량(kWh) 역산 (v2.4)
  //   총액은 kWh 에 대해 단조 비감소 → 이진 탐색으로 total >= target 인 최소 k 를 찾고 k·k−1 중 차이가 가장 작은 쪽을 고른다.
  //   반환: { kwh, total, diff } (diff = |total − 입력 금액|). 왕복 calcKepcoBill(kwhForBill(x).kwh).total === x.total 보장.
  function kwhForBill(amount, month) {
    if (month === undefined || month === null || month === '') month = 12;
    month = clampMonth(month);
    var num = Number(String(amount == null ? '' : amount).replace(/[^0-9.]/g, ''));
    var target = Math.round(num);
    if (!isFinite(target) || target <= 0) return null;
    var lo = 0, hi = 2000;
    while (lo < hi) {
      var mid = Math.floor((lo + hi) / 2);
      if (calcKepcoBill(mid, month).total >= target) hi = mid; else lo = mid + 1;
    }
    var cands = [lo, Math.max(0, lo - 1)];
    var best = null;
    for (var i = 0; i < cands.length; i++) {
      var k = cands[i];
      var t = calcKepcoBill(k, month).total;
      var df = Math.abs(t - target);
      if (!best || df < best.diff || (df === best.diff && k < best.kwh)) best = { kwh: k, total: t, diff: df };
    }
    return best;
  }

  return {
    TARIFF: TARIFF,
    isSummerMonth: isSummerMonth,
    isSuperMonth: isSuperMonth,
    clampMonth: clampMonth,
    calcKepcoBill: calcKepcoBill,
    marginalCost: marginalCost,
    effectiveRate: effectiveRate,
    nextCliff: nextCliff,
    deltaForProduct: deltaForProduct,
    kwhForBill: kwhForBill,
    won: won
  };
}));
