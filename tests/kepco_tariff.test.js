#!/usr/bin/env node
/* 단위 테스트: lib/kepco_tariff.js — 스펙 §2-1·§5-4 검증값
 * 실행: node tests/kepco_tariff.test.js
 */
const T = require('../lib/kepco_tariff.js');
let pass = 0, fail = 0;
function eq(name, got, want) {
  const ok = got === want;
  if (ok) pass++; else fail++;
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + ' — got ' + got + (ok ? '' : ' want ' + want));
}
const b = (k, m) => T.calcKepcoBill(k, m);
const d = (k0, c, m) => T.deltaForProduct(k0, c, m);

// 1) 350kWh(12월) = 70,640원
eq('350kWh month=12 → 70,640원', b(350, 12).total, 70640);
eq('350kWh month=12 → 2구간', b(350, 12).tier, 2);
eq('350kWh month=12 → 기본요금 1,600', b(350, 12).baseFee, 1600);
eq('350kWh month=12 → 전기요금계 62,690', b(350, 12).subtotal, 62690);
eq('350kWh month=12 → 부가세 6,269', b(350, 12).vat, 6269);
eq('350kWh month=12 → 기금 1,690', b(350, 12).fund, 1690);

// 2) 400 → 401kWh 차액 +6,780원 (400kWh 문턱)
eq('400kWh 83,530원', b(400, 12).total, 83530);
eq('401kWh 90,310원', b(401, 12).total, 90310);
eq('400→401 차액 +6,780원', b(401, 12).total - b(400, 12).total, 6780);
eq('400kWh 2구간 → 401kWh 3구간', b(400, 12).tier * 10 + b(401, 12).tier, 23);

// 3) 200 → 201kWh 차액 +1,040원
eq('200kWh 31,220원', b(200, 12).total, 31220);
eq('201kWh 32,260원', b(201, 12).total, 32260);
eq('200→201 차액 +1,040원', b(201, 12).total - b(200, 12).total, 1040);
eq('200kWh 1구간 → 201kWh 2구간', b(200, 12).tier * 10 + b(201, 12).tier, 12);

// 4) 하계(7~8월): 구간 300/450kWh · 450→451 차액 +6,790원
eq('7월 450kWh 2구간 유지', b(450, 7).tier, 2);
eq('7월 451kWh 3구간', b(451, 7).tier, 3);
eq('7~8월 450→451 차액 +6,790원', b(451, 7).total - b(450, 7).total, 6790);
eq('7월 300kWh 1구간', b(300, 7).tier, 1);
eq('7월 301kWh 2구간', b(301, 7).tier, 2);
eq('8월 451kWh 3구간', b(451, 8).tier, 3);
eq('12월 301kWh 는 2구간(하계 완화 미적용)', b(301, 12).tier, 2);
eq('7월 401kWh 3구간(일반 400 경계 아님)', b(401, 7).tier, 2);

// 5) 슈퍼유저: 7·8·12·1·2월만 1,000kWh 초과분 736.2원
eq('12월 1,050kWh 4구간(슈퍼유저)', b(1050, 12).tier, 4);
eq('1월 1,050kWh 4구간', b(1050, 1).tier, 4);
eq('2월 1,050kWh 4구간', b(1050, 2).tier, 4);
eq('7월 1,050kWh 4구간', b(1050, 7).tier, 4);
eq('5월 1,050kWh 3구간(슈퍼유저 미적용)', b(1050, 5).tier, 3);
eq('11월 1,050kWh 3구간(슈퍼유저 미적용)', b(1050, 11).tier, 3);
// 12월 1,001kWh 추가분은 736.2원, 5월은 307.3원
const dm12 = b(1001, 12).energyFee - b(1000, 12).energyFee;
const dm5 = b(1001, 5).energyFee - b(1000, 5).energyFee;
eq('12월 1000→1001 전력량요금 증가 736.2 (슈퍼유저)', Math.round(dm12 * 10) / 10, 736.2);
eq('5월 1000→1001 전력량요금 증가 307.3', Math.round(dm5 * 10) / 10, 307.3);
// 한계 실단가(이론값): 12월 1,000kWh 이상은 슈퍼유저 (736.2+14)*1.1*1.027 ≈ 847.4원
eq('12월 1,000kWh 이상 한계 실단가 ≈ 847원', Math.abs(T.effectiveRate(1000, 12) - Math.round((736.2 + 14) * 1.1 * 1.027)) <= 1, true);

// 6) 세금 포함 한계 실단가: 1구간 151 · 2구간 258 · 3구간 363 (스펙 151~363원/kWh)
eq('세후 한계 실단가 1구간 ≈ 151원', Math.abs(T.effectiveRate(100, 12) - 151) <= 1, true);
eq('세후 한계 실단가 2구간 ≈ 258원', Math.abs(T.effectiveRate(300, 12) - 258) <= 1, true);
eq('세후 한계 실단가 3구간 ≈ 363원', Math.abs(T.effectiveRate(500, 12) - 363) <= 1, true);
eq('3구간/1구간 ≈ 2.4배', Math.abs(T.effectiveRate(500, 12) / T.effectiveRate(100, 12) - 2.4) < 0.05, true);
eq('effectiveRate: 5월 500kWh 는 3구간 단가(363)', Math.abs(T.effectiveRate(500, 5) - 363) <= 1, true);

// 7) deltaForProduct: 360kWh + 48.7kWh(제습기 LG전자 브랜드 평균) → 400 문턱 돌파
const dd = d(360, 48.7, 12);
eq('360kWh 기준 48.7kWh 추가 → 409kWh', dd.after.kwh, 409);
eq('360kWh 기준 48.7kWh 추가 → +19,990원', dd.deltaBill, 19990);
eq('라벨 표기(48.7×160=7,792 → 7,790원)', dd.labelMonthlyCost, 7790);
eq('라벨 대비 격차 +12,200원', dd.hiddenGap, 12200);
eq('400kWh 문턱 돌파', dd.crossedCliff, true);
eq('문턱을 넘었으므로 남은 문턱 0kWh', dd.remainingToCliff, 0);
eq('2구간 → 3구간', dd.tierBefore * 10 + dd.tierAfter, 23);
// 미돌파 사례: 360kWh + 8.18kWh(공기청정기 위닉스 평균) → 368kWh
const dn = d(360, 8.18, 12);
eq('360kWh 기준 8.18kWh 추가 → +2,060원', dn.deltaBill, 2060);
eq('미돌파: 400kWh 까지 32kWh 남음', dn.remainingToCliff, 32);
eq('미돌파 crossedCliff=false', dn.crossedCliff, false);
// 0kWh 추가 → 0원
eq('0kWh 추가 → 0원', d(360, 0, 12).deltaBill, 0);
// 월 clamp
eq('month 문자열/범위 밖 → 12월로 보정', T.calcKepcoBill(350, 99).month, 12);
eq('month 미지정 → 12월', T.calcKepcoBill(350).month, 12);
eq('숫자 아닌 kwh → 0kWh (기본요금 910 + 부가세·기금 → 1,020원)', T.calcKepcoBill('abc', 12).total, 1020);
eq('음수 kwh → 0kWh', T.calcKepcoBill(-50, 12).kwh, 0);

// 8) 350kWh 검증값은 브라우저 UMD의 window.KepcoTariff 와 동일 함수
eq('deltaForProduct(360,48.7).before.total = 73,220', d(360, 48.7, 12).before.total, 73220);

// 9) v2.4 지난달 고지서 금액 → kWh 역산 (kwhForBill)
eq('kwhForBill(73,220 · 12월) → 360kWh', T.kwhForBill(73220, 12).kwh, 360);
eq('kwhForBill(73,220).total = 73,220 · diff 0', T.kwhForBill(73220, 12).total, 73220);
eq('kwhForBill(83,530) → 400kWh (절벽 직전)', T.kwhForBill(83530, 12).kwh, 400);
eq('kwhForBill(90,310) → 401kWh (절벽 돌파)', T.kwhForBill(90310, 12).kwh, 401);
eq('kwhForBill(46,320 · 7월) → 300kWh (하계 300/450)', T.kwhForBill(46320, 7).kwh, 300);
eq('kwhForBill(73,225) → 360kWh diff 5 (가장 가까운 값)', T.kwhForBill(73225, 12).diff, 5);
eq('kwhForBill(150~600kWh 전 구간) 왕복 total 오차 0 · kwh 일치', (function () { for (var k = 150; k <= 600; k++) { var b0 = T.calcKepcoBill(k, 12); var r0 = T.kwhForBill(b0.total, 12); if (r0.total !== b0.total || r0.kwh !== k) return false; } return true; })(), true);
eq('kwhForBill(숫자 아님) → null', T.kwhForBill('abc', 12), null);

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
