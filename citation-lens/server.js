'use strict';
/* ============================================================================
 * 한 달 뒤 고지서 — server.js v2.2 (SSR + GenRank API v2 주간 판 캐시 + 한전 누진 엔진 + KEA 공시 교차)
 *
 * ── 오류 분기 표 (모든 외부 호출과 화면 분기를 여기서 전부 나열한다) ────────────
 *  | 상황                                   | HTTP | 코드            | 화면/동작                                  |
 *  |----------------------------------------|------|-----------------|--------------------------------------------|
 *  | GenRank 키 없음                        | 503  | NO_KEY          | /api/status connected:false · SSR 은 503 안내 |
 *  | GenRank 404 (없는 질문/엔티티/카테고리) | 404  | NOT_FOUND       | 404 페이지 + 가전 질문 3개 링크            |
 *  | GenRank 401/403                        | 503  | UNAUTHORIZED    | 상태 패널 + 다시 시도                      |
 *  | GenRank 429                            | 503  | RATE_LIMITED    | Retry-After 안내 + 다시 시도               |
 *  | GenRank 5xx                            | 502  | UPSTREAM_ERROR  | 상태 패널 + 다시 시도                      |
 *  | GenRank 타임아웃(기본 8초)             | 504  | TIMEOUT         | 상태 패널("응답이 늦습니다") + 다시 시도   |
 *  | GenRank 연결 실패                      | 502  | NETWORK         | 상태 패널 + 다시 시도                      |
 *  | 응답은 왔는데 responses/entities 0개   | 200  | EMPTY           | 빈 응답 안내 + 다른 질문 링크              |
 *  | KEA 미매칭(모델·브랜드 모두 없음)      | 200  | KEA_UNMATCHED   | 비가전/미커버 안내 + 가전 질문 3개 추천    |
 *  | KEA 브랜드 평균 폴백                   | 200  | (badge)         | "브랜드 공시 모델 평균(N개 모델)" 뱃지     |
 *  | 주간 판 API 오류(저장 판 있음)         | 200  | STALE_CACHE     | 마지막 저장 edition 으로 렌더 · 상태줄 "오프라인 캐시 기준" |
 *  | 알 수 없는 경로                        | 404  | NOT_FOUND       | 404 페이지                                 |
 *  | /states                                | 200  | —               | 10개 상태 블록을 실제 컴포넌트로 렌더      |
 * ── 키는 서버 환경변수 GENRANK_API_KEY 에만 (HTML·JS·응답 어디에도 출력하지 않음) ──
 * ── 주간 판(edition) 캐시: lib/genrank_cache.js — /runs?language=ko&weeks=1(최신 주 확인, 1시간 1회)
 *    → data/genrank-editions/{week_start}.json 있으면 HIT (API 재호출 0)
 *    → 새 주 완료 시 6회 순차 수집 → 원자적 저장 → REFRESHED_NEW_WEEK → 전주 대비 ▲▼ 계산 ──
 * ========================================================================== */

const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const PORT = parseInt(process.env.PORT || '8787', 10);
const ENV_KEY = (process.env.GENRANK_API_KEY || '').trim();
const UPSTREAM_BASE = (process.env.GENRANK_API_BASE || 'https://www.genrank.com/api/v2').replace(/\/$/, '');
const SITE_ORIGIN = (process.env.SITE_ORIGIN || 'https://citation-lens.onrender.com').replace(/\/$/, '');
const GR_TIMEOUT_MS = parseInt(process.env.GENRANK_TIMEOUT_MS || '8000', 10);
const WEEK_NOTE_DATE = '2026-12-23';
const RECENT_24M_CUTOFF = '2024-12-23';

const Kepco = require('./lib/kepco_tariff.js');
const EditionCache = require('./lib/genrank_cache.js');
const KEA = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'kea_power_index.json'), 'utf8'));

// ── 데모 질문 3개 (모두 측정주 2026-12-20 · 서로 다른 KEA 공시 품목) ─────────────
const DEMO_QUESTIONS = [
  { slug: 'home-air-best-humidity', kea: 'dehumidifier', category: 'products-home-air', short: '제습기 어디 브랜드가 좋아?' },
  { slug: 'air-purifiers-offer-value-money-ko', kea: 'air_purifier', category: 'products-home-air', short: '가성비 좋은 공기청정기는?' },
  { slug: 'home-vacuums-best-general', kea: 'vacuum', category: 'products-home-vacuums', short: '청소기 어디 브랜드가 제일 좋아?' }
];
const DEFAULT_SLUG = 'home-air-best-humidity';
const DEMO_BY_SLUG = Object.fromEntries(DEMO_QUESTIONS.map((q) => [q.slug, q]));
const KEA_CATS = ['dehumidifier', 'air_purifier', 'vacuum'];
const KEA_CAT_KO = { dehumidifier: '제습기', air_purifier: '공기청정기', vacuum: '전기진공청소기' };
const KEA_ITEM_NO = { dehumidifier: 145, air_purifier: 121, vacuum: 115 };
const KEA_TOTAL_MODELS = KEA_CATS.reduce((s, c) => s + ((KEA.models[c] || []).length), 0);
const APPLIANCE_CATEGORY_KO = {
  'products-home-air': '공기청정기 및 냉난방 가전',
  'products-home-vacuums': '청소기 및 로봇청소기',
  'products-home-appliances-major': '대형 가전',
  'products-home-appliances-small': '소형 주방가전'
};
const CATEGORY_KEA = {
  'products-home-air': ['dehumidifier', 'air_purifier'],
  'products-home-vacuums': ['vacuum'],
  'products-home-appliances-major': [],
  'products-home-appliances-small': []
};
// 브랜드 → GenRank 엔티티 slug 폴백 (API 응답 entities[].slug 를 우선 사용)
const BRAND_GENRANK_SLUG = { 'LG전자': 'lg전자', '위닉스': '위닉스', '삼성전자': '삼성' };
const PRESETS = [
  ['1인 원룸 여름 280kWh', 280, 7],
  ['3인 아파트 12월 360kWh', 360, 12],
  ['4인 가족 한여름 450kWh', 450, 7]
];

function keaCategoryForSlug(slug) {
  const s = String(slug || '');
  if (DEMO_BY_SLUG[s]) return DEMO_BY_SLUG[s].kea;
  if (/humid|dehumid/i.test(s)) return 'dehumidifier';
  if (/vacuum/i.test(s)) return 'vacuum';
  if (/air-purifier|purifier|home-air-best-pet|home-air-best-large-space/i.test(s)) return 'air_purifier';
  return null;
}

// ── 공통 수치 함수 ────────────────────────────────────────────────────────────
function medianOf(arr) {
  if (!arr || !arr.length) return null;
  const s = arr.slice().sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : Math.round(((s[mid - 1] + s[mid]) / 2) * 100) / 100;
}
function round1(v) { return Math.round(Number(v) * 10) / 10; }
function round2(v) { return Math.round(Number(v) * 100) / 100; }
function fmt2(n) { return Number(n).toFixed(2); }
function pct1(v) { return Number(v).toFixed(1); }

/** 품목 전체 최저 전력 모델(C열) — 월 전력량 오름차순, 동률이면 등급↑(1등급 우선) → 공시일↑ */
function pickLowestModel(cat) {
  const models = (KEA.models[cat] || []).slice();
  if (!models.length) return null;
  models.sort((a, b) => (a.monthly_kwh - b.monthly_kwh)
    || ((a.grade == null ? 9 : a.grade) - (b.grade == null ? 9 : b.grade))
    || String(a.completed_at || '').localeCompare(String(b.completed_at || '')));
  const m = models[0];
  return { model: m.model, brand: m.brand, monthly_kwh: m.monthly_kwh, grade: m.grade, completed_at: m.completed_at, no: m.no, cat };
}

// ── KEA 매칭 인덱스 (모델코드 정규화 맵 + 브랜드 별칭 길이순) ───────────────────
const MODEL_INDEX = {};
const BRAND_ALIASES = {};
const CAT_BEST = {};
const KEA_CROSS = {};
(function buildKeaIndex() {
  for (const cat of KEA_CATS) {
    const models = KEA.models[cat] || [];
    const idx = new Map();
    for (const m of models) {
      const k = normCode(m.model);
      if (k && !idx.has(k)) idx.set(k, m);
    }
    MODEL_INDEX[cat] = idx;
    const lookup = KEA.brand_lookup[cat] || {};
    BRAND_ALIASES[cat] = Object.keys(lookup).map((a) => ({ alias: a, key: lookup[a] })).sort((a, b) => b.alias.length - a.alias.length);
    // 품목 전체 1등급 대안: 최근 24개월 1등급 최저 → 1등급 최저 → 전체 최저
    const g1 = models.filter((m) => m.grade === 1);
    const recent = g1.filter((m) => (m.completed_at || '') >= RECENT_24M_CUTOFF);
    const byKwh = (a, b) => a.monthly_kwh - b.monthly_kwh || String(a.completed_at || '').localeCompare(String(b.completed_at || ''));
    const pick = (arr) => (arr.length ? arr.slice().sort(byKwh)[0] : null);
    CAT_BEST[cat] = {
      grade1_recent: pick(recent), grade1: pick(g1), lowest: pickLowestModel(cat),
      total: models.length, brands: Object.keys(KEA.brand_averages[cat] || {}).length
    };
  }
})();

// 로딩 시 계산: KEA 단독 교차 통계 (등급 격차·최저 모델)
(function buildKeaCross() {
  for (const cat of KEA_CATS) {
    const models = KEA.models[cat] || [];
    const ba = KEA.brand_averages[cat] || {};
    const kwhs = models.map((m) => m.monthly_kwh).filter((v) => v > 0).slice().sort((a, b) => a - b);
    const mean = kwhs.length ? kwhs.reduce((s, v) => s + v, 0) / kwhs.length : 0;
    const g1 = models.filter((m) => m.grade === 1).map((m) => m.monthly_kwh).slice().sort((a, b) => a - b);
    const g4 = models.filter((m) => m.grade === 4).map((m) => m.monthly_kwh);
    const g5 = models.filter((m) => m.grade === 5).map((m) => m.monthly_kwh);
    const g1Median = medianOf(g1);
    const brandEntries = Object.keys(ba).map((b) => ({ brand: b, monthly_kwh: ba[b].monthly_kwh, sample_count: ba[b].sample_count }));
    const brandN3 = brandEntries.filter((x) => x.sample_count >= 3).slice().sort((a, b) => a.monthly_kwh - b.monthly_kwh);
    const recent = models.filter((m) => (m.completed_at || '') >= RECENT_24M_CUTOFF).slice().sort((a, b) =>
      (a.monthly_kwh - b.monthly_kwh) || ((a.grade == null ? 9 : a.grade) - (b.grade == null ? 9 : b.grade)) || String(a.completed_at || '').localeCompare(String(b.completed_at || '')));
    const recentPick = recent.length ? recent[0] : null;
    KEA_CROSS[cat] = {
      modelCount: models.length,
      brandCount: Object.keys(ba).length,
      meanKwh: round2(mean),
      medianKwh: medianOf(kwhs),
      grade1Count: g1.length,
      grade1Share: round1(g1.length / models.length * 100),
      grade1Min: g1.length ? g1[0] : null,
      grade1Max: g1.length ? g1[g1.length - 1] : null,
      grade1Ratio: g1.length ? round2(g1[g1.length - 1] / g1[0]) : null,
      grade1Median: g1Median,
      grade4Count: g4.length,
      grade4Below: g1Median != null ? g4.filter((v) => v < g1Median).length : null,
      grade4BelowShare: g1Median != null && g4.length ? round1(g4.filter((v) => v < g1Median).length / g4.length * 100) : null,
      grade5Count: g5.length,
      grade5Share: round1(g5.length / models.length * 100),
      grade5Below: g1Median != null ? g5.filter((v) => v < g1Median).length : null,
      grade5BelowShare: g1Median != null && g5.length ? round1(g5.filter((v) => v < g1Median).length / g5.length * 100) : null,
      brandAvgMin: brandN3.length ? { brand: brandN3[0].brand, monthly_kwh: brandN3[0].monthly_kwh } : null,
      brandAvgMax: brandN3.length ? { brand: brandN3[brandN3.length - 1].brand, monthly_kwh: brandN3[brandN3.length - 1].monthly_kwh } : null,
      brandAvgRatio: brandN3.length ? round2(brandN3[brandN3.length - 1].monthly_kwh / brandN3[0].monthly_kwh) : null,
      modelRatio: kwhs.length ? round2(kwhs[kwhs.length - 1] / kwhs[0]) : null,
      lowestModel: pickLowestModel(cat),
      lowestRecent24Model: recentPick ? { model: recentPick.model, brand: recentPick.brand, monthly_kwh: recentPick.monthly_kwh, grade: recentPick.grade, completed_at: recentPick.completed_at, no: recentPick.no, cat } : null
    };
  }
})();

function normCode(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
function commonPrefix(a, b) { let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; return i; }

function matchBrand(name, cat) {
  const hay = String(name || '').toLowerCase();
  let best = null;
  for (const { alias, key } of BRAND_ALIASES[cat] || []) {
    const al = alias.toLowerCase();
    if (al.length < 2) continue;
    const i = hay.indexOf(al);
    if (i < 0) continue;
    if (/^[a-z0-9]+$/.test(al)) {
      // ASCII 별칭은 낱말 경계 확인 (예: 'LG' 가 'LGE' 안에서 걸리지 않게)
      const before = i > 0 ? hay[i - 1] : ' ';
      const after = hay[i + al.length] || ' ';
      if (/[a-z0-9]/.test(before) || /[a-z0-9]/.test(after)) continue;
    }
    // 브랜드 이름이 엔티티 이름의 앞쪽에 나올수록 그 제품의 회사 (예: '삼성전자 블루스카이 3100' → 삼성전자, not 블루스카이)
    if (!best || i < best.i || (i === best.i && al.length > best.alias.length)) best = { key, alias, i };
  }
  return best ? { key: best.key, alias: best.alias } : null;
}

/** 3단계 매칭: 1순위 모델코드 정규화 일치 → 1.5순위 앞 7~10자리 접두사 → 2순위 브랜드 공시 평균 */
function matchKea(entityName, cat) {
  if (!cat || !KEA.models[cat]) return null;
  const name = String(entityName || '');
  const rawTokens = name.match(/[A-Za-z0-9][A-Za-z0-9\-\/\.]{3,}/g) || [];
  const tokens = [];
  for (const rt of rawTokens) {
    tokens.push(normCode(rt));
    if (rt.includes('/')) for (const part of rt.split('/')) if (part.length >= 4) tokens.push(normCode(part));
  }
  const filtered = Array.from(new Set(tokens.filter((t) => t.length >= 4 && /[A-Z]/.test(t) && /\d/.test(t))));
  // 1순위: 모델명 정규화 완전 일치
  for (const t of filtered) {
    const m = MODEL_INDEX[cat].get(t);
    if (m) return { method: 'model', method_ko: '모델명 일치', cat, model: m, matched_code: t, monthly_kwh: m.monthly_kwh };
  }
  // 1.5순위: 접두사 일치 (앞 7자리 이상, 또는 8자리 이상 공통)
  let best = null;
  for (const t of filtered) {
    if (t.length < 7) continue;
    for (const m of KEA.models[cat]) {
      const c = normCode(m.model);
      if (c.length < 6) continue;
      const n = commonPrefix(t, c);
      if (n >= 7 && (n === Math.min(t.length, c.length) || n >= 8)) {
        if (!best || n > best.n || (n === best.n && m.monthly_kwh < best.monthly_kwh)) best = { n, m, code: t };
      }
    }
  }
  if (best) return { method: 'prefix', method_ko: '모델코드 접두사 일치', cat, model: best.m, matched_code: best.code, common_prefix: best.n, monthly_kwh: best.m.monthly_kwh };
  // 2순위: 브랜드 공시 평균
  const b = matchBrand(name, cat);
  if (b) {
    const avg = (KEA.brand_averages[cat] || {})[b.key];
    if (avg) return { method: 'brand', method_ko: '브랜드 공시 모델 평균', cat, brand: b.key, alias: b.alias, avg, monthly_kwh: avg.monthly_kwh };
  }
  return null;
}

/** 1등급 대안 모델: 매칭이 브랜드면 그 브랜드의 1등급 최저, 모델 일치면 다른 1등급/품목 전체 1등급 */
function altModelFor(match) {
  if (!match) return null;
  const cat = match.cat;
  if (match.method === 'brand') {
    const a = match.avg;
    if (a && a.best_1st_model) {
      return { model: a.best_1st_model, monthly_kwh: a.best_1st_monthly_kwh, label_monthly_cost: a.best_1st_label_monthly_cost,
        grade: 1, completed_at: a.best_1st_completed_at, no: a.best_1st_no, cat, kind: '브랜드 1등급 최저' };
    }
  } else if (match.method === 'model' || match.method === 'prefix') {
    const b = matchBrand(match.model.brand, cat);
    const avg = b ? (KEA.brand_averages[cat] || {})[b.key] : null;
    if (avg && avg.best_1st_model && avg.best_1st_model !== match.model.model) {
      return { model: avg.best_1st_model, monthly_kwh: avg.best_1st_monthly_kwh, label_monthly_cost: avg.best_1st_label_monthly_cost,
        grade: 1, completed_at: avg.best_1st_completed_at, no: avg.best_1st_no, cat, kind: '브랜드 1등급 최저' };
    }
  }
  const cb = CAT_BEST[cat];
  const pick = cb.grade1_recent || cb.grade1 || cb.lowest;
  if (!pick) return null;
  return { model: pick.model, monthly_kwh: pick.monthly_kwh, label_monthly_cost: pick.label_monthly_cost, grade: pick.grade,
    completed_at: pick.completed_at, no: pick.no, cat, kind: pick.grade === 1 ? '품목 1등급 최저' : '품목 최저 전력' };
}

/**
 * B열: 같은 브랜드 대안 모델
 *  - 최근 24개월 1등급 최저(avg.best_1st_model)가 AI 1위 브랜드 평균(A)보다 낮으면 그것을 B로
 *  - 아니면(1등급 모델 없음·최근 1등급 최저가 평균보다 높음) 같은 브랜드 최저 전력 모델(등급 병기)로 대체하고
 *    recentGrade1 에 최근 1등급 최저 모델을 남겨 예외 문구를 출력한다(예: 위닉스 9.38kWh > 평균 8.18kWh)
 */
function bModelFor(match) {
  if (!match) return null;
  const cat = match.cat;
  const brand = match.method === 'brand' ? match.brand : (match.model && match.model.brand);
  if (!brand) return null;
  const models = (KEA.models[cat] || []).filter((m) => m.brand === brand);
  if (!models.length) return null;
  const avg = (KEA.brand_averages[cat] || {})[brand] || {};
  const byKwhAsc = (a, b) => (a.monthly_kwh - b.monthly_kwh)
    || ((a.grade == null ? 9 : a.grade) - (b.grade == null ? 9 : b.grade))
    || ((a.completed_at ? 0 : 1) - (b.completed_at ? 0 : 1))
    || String(b.completed_at || '9999').localeCompare(String(a.completed_at || '9999'));
  let b1 = null;
  if (avg.best_1st_model) b1 = models.find((m) => m.model === avg.best_1st_model) || null;
  const aKwh = match.monthly_kwh;
  if (b1 && b1.monthly_kwh < aKwh) {
    return { model: b1.model, brand, monthly_kwh: b1.monthly_kwh, grade: b1.grade, completed_at: b1.completed_at, no: b1.no, cat,
      kind: 'recent_grade1', kindKo: '같은 브랜드 최근 24개월 1등급 최저', replaced: false, recentGrade1: null };
  }
  const lowest = models.slice().sort(byKwhAsc)[0];
  if (!lowest) return null;
  return { model: lowest.model, brand, monthly_kwh: lowest.monthly_kwh, grade: lowest.grade, completed_at: lowest.completed_at, no: lowest.no, cat,
    kind: b1 ? 'brand_lowest_replaced' : 'brand_lowest',
    kindKo: '같은 브랜드 최저 전력 모델',
    replaced: !!b1,
    recentGrade1: b1 ? { model: b1.model, monthly_kwh: b1.monthly_kwh, grade: b1.grade, completed_at: b1.completed_at } : null };
}

function matchBadge(match) {
  if (!match) return 'KEA 공시 미매칭';
  if (match.method === 'brand') return '브랜드 공시 모델 평균(' + match.avg.sample_count + '개 모델)';
  return match.method_ko + ' · ' + match.model.model;
}

function matchSpec(match) {
  if (!match) return null;
  if (match.method === 'brand') {
    return { monthly_kwh: match.monthly_kwh, gradeText: match.avg.grade_avg != null ? '평균 ' + match.avg.grade_avg + '등급' : '등급 정보 없음',
      badge: matchBadge(match), sampleCount: match.avg.sample_count, brand: match.brand,
      completedAt: match.avg.latest_completed_at, no: null, model: null, method: match.method };
  }
  const m = match.model;
  return { monthly_kwh: m.monthly_kwh, gradeText: (m.grade != null ? m.grade + '등급' : '등급 없음'), badge: matchBadge(match),
    sampleCount: 1, brand: m.brand, completedAt: m.completed_at, no: m.no, model: m.model, method: match.method };
}

// ── 한전 요금 문구 헬퍼 ──────────────────────────────────────────────────────
function cliffNoteFor(before) {
  const t = before.tier;
  if (t === 1) {
    return '*' + before.t1 + 'kWh 초과 시 기본요금 +690원 &amp; 단가 214.6원(세후 약 258원) 구간 진입';
  }
  if (t === 2) {
    return '*' + before.t2 + 'kWh 초과 시 기본요금 +' + fmtWon(Kepco.TARIFF.baseTable[2] - Kepco.TARIFF.baseTable[1]) + '원 &amp; 단가 307.3원(세후 약 363원) 구간 진입';
  }
  if (t === 3 && before.isSuperMonth) {
    return '*1,000kWh 초과 시 슈퍼유저 736.2원/kWh(세후 약 847원) 구간 진입';
  }
  return '*현재 3구간(307.3원/kWh) — 이 계절(3~6·9~11월)은 1,000kWh 초과분에도 슈퍼유저 단가가 붙지 않습니다';
}

// ── 공통 유틸 ────────────────────────────────────────────────────────────────
function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function fmtWon(n) { return Math.round(Number(n) || 0).toLocaleString('en-US'); }
function fmtNum(n, d) { const v = Number(n); if (!isFinite(v)) return '0'; return d === undefined ? String(v) : v.toFixed(d); }
function fmtKwh(n) { return Number(n).toFixed(2); }
function fmtKwhShort(n) { return Number(n).toFixed(2).replace(/\.?0+$/, ''); }
function fmtPctTrim(v) { const r = Math.round(Number(v) * 10) / 10; return r % 1 === 0 ? String(Math.round(r)) : r.toFixed(1); }
function clampInt(v, lo, hi, dflt) { const n = parseInt(v, 10); if (!isFinite(n)) return dflt; if (n < lo) return lo; if (n > hi) return hi; return n; }
function clampFloat(v, lo, hi, dflt) { let n = parseFloat(String(v).replace(',', '.')); if (!isFinite(n)) return dflt; if (n < lo) return lo; if (n > hi) return hi; return Math.round(n * 10) / 10; }
function addDays(dateStr, days) {
  const d = new Date(dateStr + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
function seasonLabel(month) {
  if (month === 7 || month === 8) return '7~8월 하계(450kWh 완화)';
  if (month === 12 || month === 1 || month === 2) return '12~2월 동계(200/400kWh·1,000kWh 슈퍼유저)';
  return '3~6·9~11월 일반(200/400kWh·슈퍼유저 없음)';
}
function eunNeun(s) {
  const ch = String(s || '').trim().slice(-1);
  const code = ch.charCodeAt(0);
  if (code >= 0xAC00 && code <= 0xD7A3) return ((code - 0xAC00) % 28) ? '은' : '는';
  return '는';
}
function shortBrandName(b) {
  if (b === '뉴페이스인터내셔널') return '뉴페이스';
  if (b === '삼성전자') return '삼성';
  return b;
}
function brandSlugFor(brand, ranking) {
  if (ranking) {
    const exact = ranking.rows.find((r) => r.name === brand && r.slug);
    if (exact) return exact.slug;
  }
  if (BRAND_GENRANK_SLUG[brand]) return BRAND_GENRANK_SLUG[brand];
  if (ranking) {
    const m = ranking.rows.find((r) => r.slug && r.name && String(r.name).toLowerCase().includes(String(brand).toLowerCase()));
    if (m) return m.slug;
  }
  return null;
}
function entityGenrankLink(slug, label, extraClass) {
  if (!slug) return esc(label || '');
  return '<a class="genrank-link' + (extraClass ? ' ' + extraClass : '') + '" href="https://www.genrank.com/ko-kr/e/' + encodeURIComponent(slug) + '" target="_blank" rel="noopener noreferrer" data-genrank-link>' + esc(label || slug) + ' ↗</a>';
}

// ── GenRank 실시간 호출 (주간 판 캐시에 없는 질문·카테고리·엔티티·프록시용) ──────
const inflight = new Map();
async function grFetch(pathWithQuery) {
  const key = ENV_KEY;
  if (!key) return { ok: false, status: 503, code: 'NO_KEY', error: 'GENRANK_API_KEY 가 서버에 설정되지 않았습니다' };
  const url = UPSTREAM_BASE + pathWithQuery;
  if (inflight.has(url)) return inflight.get(url);
  const p = (async () => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), GR_TIMEOUT_MS);
    try {
      const res = await fetch(url, { headers: { Authorization: 'Bearer ' + key, Accept: 'application/json' }, signal: ctrl.signal });
      clearTimeout(timer);
      const text = await res.text();
      let data = null; try { data = JSON.parse(text); } catch (e) { /* 비JSON */ }
      if (res.ok) return { ok: true, status: res.status, data };
      const code = res.status === 404 ? 'NOT_FOUND' : res.status === 401 || res.status === 403 ? 'UNAUTHORIZED'
        : res.status === 429 ? 'RATE_LIMITED' : res.status >= 500 ? 'UPSTREAM_ERROR' : 'HTTP_' + res.status;
      return { ok: false, status: res.status, code, error: (data && (data.error || data.message)) || ('GenRank API ' + res.status), data };
    } catch (e) {
      clearTimeout(timer);
      const timedOut = e && e.name === 'AbortError';
      return { ok: false, status: timedOut ? 504 : 502, code: timedOut ? 'TIMEOUT' : 'NETWORK',
        error: timedOut ? 'GenRank API 응답이 ' + Math.round(GR_TIMEOUT_MS / 1000) + '초 안에 오지 않았습니다' : ('GenRank API 연결 실패: ' + (e && e.message ? e.message : e)) };
    }
  })();
  inflight.set(url, p);
  try { return await p; } finally { inflight.delete(url); }
}

/** 오류 코드 → HTTP 상태 (NOT_FOUND 404 · TIMEOUT 504 · RATE_LIMITED/NO_KEY/UNAUTHORIZED 503 · 그 외 502) */
function httpStatusForCode(code) {
  if (code === 'NOT_FOUND') return 404;
  if (code === 'TIMEOUT') return 504;
  if (code === 'RATE_LIMITED' || code === 'NO_KEY' || code === 'UNAUTHORIZED') return 503;
  return 502;
}

// ── GenRank 데이터 해석: 엔티티 순위 · cells_4w ───────────────────────────────
/**
 * 6개 모델 답변의 추천 목록(entities[].rank)을 모아 순위를 만든다.
 * 정렬: ① 1순위(rank 1)로 꼽힌 모델 수 ↓ ② 추천 목록에 오른 모델 수 ↓ ③ 평균 순위 ↑ ④ 이름
 */
function rankEntities(data) {
  const responses = (data && data.responses) || [];
  const totalModels = responses.length;
  const map = new Map();
  for (const r of responses) {
    for (const e of (r.entities || [])) {
      if (e.role && e.role !== 'answer') continue;
      let a = map.get(e.id || e.slug || e.name);
      if (!a) { a = { id: e.id, slug: e.slug, name: e.name, models: 0, rank1: 0, rankSum: 0, ranked: 0, bestRank: null }; map.set(e.id || e.slug || e.name, a); }
      a.models += 1;
      if (typeof e.rank === 'number' && e.rank > 0) {
        a.rankSum += e.rank; a.ranked += 1;
        if (a.bestRank === null || e.rank < a.bestRank) a.bestRank = e.rank;
        if (e.rank === 1) a.rank1 += 1;
      }
    }
  }
  const rows = Array.from(map.values()).map((a) => Object.assign(a, {
    avgRank: a.ranked ? Math.round((a.rankSum / a.ranked) * 100) / 100 : null,
    mentionRate: totalModels ? a.models / totalModels : 0
  }));
  rows.sort((x, y) => (y.rank1 - x.rank1) || (y.models - x.models) || ((x.avgRank == null ? 99 : x.avgRank) - (y.avgRank == null ? 99 : y.avgRank)) || String(x.name).localeCompare(String(y.name), 'ko'));
  rows.forEach((r, i) => { r.pos = i + 1; });
  return { rows, totalModels };
}

function cells4wFor(data, entityId) {
  const c4 = data && data.cells_4w;
  if (!c4 || !Array.isArray(c4.cells)) return null;
  const mine = c4.cells.filter((c) => c.entity_id === entityId);
  if (!mine.length) return { from: c4.from_week, to: c4.to_week, mentions: 0, trials: 0, rate: 0, cells: 0 };
  const mentions = mine.reduce((s, c) => s + (c.mentions || 0), 0);
  const trials = mine.reduce((s, c) => s + (c.trials || 0), 0);
  return { from: c4.from_week, to: c4.to_week, mentions, trials, rate: trials ? mentions / trials : 0, cells: mine.length };
}

// ── 교차 통계: GenRank 응답 엔티티 × KEA 공시 ──────────────────────────────────
/**
 * computeCrossStats(ranking, prevRanking, cat, data)
 *  - coverage: ranking.rows 전체 → matchKea → method==='brand' ? brand : model.brand 집합 ÷ KEA 공시 브랜드 수
 *              n≥3 미언급 브랜드 수 · 미언급 최저 평균 전력 브랜드 · 미언급 최저 개별 모델
 *  - grade: KEA 단독 등급 분포(1등급 범위·배수·중간값, 5·4등급이 1등급 중간값보다 저전력인 비율)
 *  - movers: 현재 상위 15위 ∩ 전주 순위, rankDelta = prevPos − currPos, |Δ| 내림차순 상위 3
 */
function computeCrossStats(ranking, prevRanking, cat) {
  const models = KEA.models[cat] || [];
  const ba = KEA.brand_averages[cat] || {};
  const brands = Object.keys(ba);
  const mentioned = new Set();
  for (const r of ranking.rows) {
    const m = matchKea(r.name, cat);
    if (!m) continue;
    const b = m.method === 'brand' ? m.brand : (m.model && m.model.brand);
    if (b) mentioned.add(b);
  }
  const unmentioned = brands.filter((b) => !mentioned.has(b));
  const un3 = unmentioned
    .filter((b) => (ba[b].sample_count || 0) >= 3)
    .map((b) => ({ brand: b, monthly_kwh: ba[b].monthly_kwh, sample_count: ba[b].sample_count, grade_avg: ba[b].grade_avg }))
    .sort((a, b) => (a.monthly_kwh - b.monthly_kwh) || (b.sample_count - a.sample_count) || a.brand.localeCompare(b.brand, 'ko'));
  const unBrandSet = new Set(unmentioned);
  const unModels = models.filter((m) => unBrandSet.has(m.brand)).slice().sort((a, b) =>
    (a.monthly_kwh - b.monthly_kwh) || ((a.grade == null ? 9 : a.grade) - (b.grade == null ? 9 : b.grade)) || String(a.completed_at || '').localeCompare(String(b.completed_at || '')));
  const unLow = unModels[0] || null;
  const coverage = {
    mentionedBrands: mentioned.size,
    totalBrands: brands.length,
    mentionPct: round1(mentioned.size / brands.length * 100),
    mentionedList: Array.from(mentioned),
    unmentionedCount: unmentioned.length,
    unmentionedN3: un3.length,
    lowestUnmentionedBrand: un3[0] || null,
    lowestUnmentionedModel: unLow ? { brand: unLow.brand, model: unLow.model, monthly_kwh: unLow.monthly_kwh, grade: unLow.grade, completed_at: unLow.completed_at } : null
  };
  const gr = Object.assign({}, KEA_CROSS[cat]);
  const movers = [];
  if (prevRanking) {
    const prevPos = {};
    for (const r of prevRanking.rows) prevPos[r.id || r.slug || r.name] = r.pos;
    for (const r of ranking.rows.slice(0, 15)) {
      const pp = prevPos[r.id || r.slug || r.name];
      if (pp == null) continue;
      const delta = pp - r.pos;
      if (delta === 0) continue;
      movers.push({ pos: r.pos, prevPos: pp, delta, name: r.name, slug: r.slug, id: r.id, rank1: r.rank1, models: r.models });
    }
    movers.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta) || a.pos - b.pos);
  }
  return { coverage, grade: gr, movers: movers.slice(0, 3) };
}

/** 질문별 급변(다른 질문 급변 링크용) — 주간 판 3개 질문의 전주 대비 |Δ| 상위 3 */
function computeMoversAll(edition) {
  if (!edition || !edition.questions) return [];
  const out = [];
  for (const q of DEMO_QUESTIONS) {
    const eq = edition.questions[q.slug];
    if (!eq || !eq.current || !eq.prev) { out.push({ slug: q.slug, short: q.short, top: [] }); continue; }
    const rk = rankEntities(eq.current);
    const prk = rankEntities(eq.prev);
    const prevPos = {};
    for (const r of prk.rows) prevPos[r.id || r.slug || r.name] = r.pos;
    const ms = [];
    for (const r of rk.rows.slice(0, 15)) {
      const pp = prevPos[r.id || r.slug || r.name];
      if (pp == null) continue;
      const delta = pp - r.pos;
      if (delta === 0) continue;
      ms.push({ pos: r.pos, prevPos: pp, delta, name: r.name, slug: r.slug });
    }
    ms.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta) || a.pos - b.pos);
    out.push({ slug: q.slug, short: q.short, top: ms.slice(0, 3) });
  }
  return out;
}

// ── v2.2 확정 카피 — 첫 화면 #heroLead (서버 SSR·app.js 슬라이더 동기화 공용 템플릿) ──
function heroLeadText(item, baseKwh, labelMonthlyCost, deltaBill) {
  return 'AI 추천이 숨긴 누진세 고지서 판독기';
}

// ── v2.2 #revisit 이번 주 변동 — 1위 변동(있으면) + movers 상위 (최대 3) ─────────
function revisitMovers(model) {
  const out = [];
  const seen = new Set();
  const push = (name, delta, pos, prevPos) => {
    if (!name || !delta || seen.has(name)) return;
    seen.add(name);
    out.push({ name, delta, pos, prevPos });
  };
  if (model.prevPos != null && model.top && model.top.pos !== model.prevPos) {
    push(model.top.name, model.prevPos - model.top.pos, model.top.pos, model.prevPos);
  }
  for (const mv of ((model.cross && model.cross.movers) || [])) push(mv.name, mv.delta, mv.pos, mv.prevPos);
  return out.slice(0, 3);
}

// ── 확정 카피 3세트 (질문별 H1·서브·title·og·공유 카드) ────────────────────────
function buildQuestionCopy(m) {
  const { keaCat, top, match, spec, delta, B, C, deltaB, deltaC, cross, baseKwh, month } = m;
  const variant = keaCat === 'air_purifier' ? 'air_purifier' : (keaCat === 'vacuum' ? 'vacuum' : 'dehumidifier');
  const brand = match ? (match.brand || (match.model && match.model.brand) || top.name) : top.name;
  const aKwh = spec.monthly_kwh;
  const dA = delta.deltaBill;
  const dB = deltaB ? deltaB.deltaBill : null;
  const dC = deltaC ? deltaC.deltaBill : null;
  const annualA = dA * 12;
  const annualB = dB != null ? dB * 12 : null;
  const annualC = dC != null ? dC * 12 : null;
  const annualDiffAC = dC != null ? Math.abs(dA - dC) * 12 : null;
  const annualDiffAB = dB != null ? Math.abs(dA - dB) * 12 : null;
  const cliffKwh = delta.cliff ? delta.cliff.kwh : ((month === 7 || month === 8) ? 450 : 400);
  const crossed = !!delta.crossedCliff;
  const remain = delta.remainingToCliff;
  const cv = cross.coverage;
  const gr = cross.grade;
  const itemFull = KEA_CAT_KO[keaCat] || '';
  const itemShort = variant === 'vacuum' ? '청소기' : itemFull;
  const cModel = C ? C.model : '';
  const cBrand = C ? C.brand : '';
  const cKwh = C ? C.monthly_kwh : null;
  let g1Kwh = null, g1Model = null, g1Completed = null, pctMore = null;
  if (variant === 'air_purifier') {
    if (B && B.recentGrade1) {
      g1Model = B.recentGrade1.model; g1Kwh = B.recentGrade1.monthly_kwh; g1Completed = B.recentGrade1.completed_at;
    } else if (B) {
      g1Model = B.model; g1Kwh = B.monthly_kwh; g1Completed = B.completed_at;
    }
    pctMore = g1Kwh != null ? Math.round((g1Kwh / aKwh - 1) * 1000) / 10 : 0;
  }
  const rec = gr.lowestRecent24Model;
  const recDelta = rec ? Kepco.deltaForProduct(baseKwh, rec.monthly_kwh, month).deltaBill : null;
  const thresholdPhrase = crossed ? (cliffKwh + 'kWh 문턱을 넘어') : (cliffKwh + 'kWh 문턱까지 ' + remain + 'kWh 남은 채');
  const shareThreshold = crossed ? (cliffKwh + 'kWh 누진 문턱을 넘어') : (cliffKwh + 'kWh 문턱까지 ' + remain + 'kWh 남은 채');

  // v2.2 첫 화면 #heroLead — [서비스 정체성 → 결제 직전 순간 → 라벨 vs 고지서 역설] 한 문장 (질문별 동적)
  const heroLead = heroLeadText(itemShort, baseKwh, delta.labelMonthlyCost, dA);
  const h1ShortThreshold = crossed ? (fmtWon(cliffKwh) + 'kWh 돌파') : (fmtWon(cliffKwh) + 'kWh 문턱까지 ' + remain + 'kWh');

  let h1, sub, title, description, ogTitle, ogImageAlt, share;
  if (variant === 'dehumidifier') {
    h1 = baseKwh + 'kWh에 AI 1위 ' + brand + ' ' + itemFull + ' 더하면 ' + h1ShortThreshold + ' — 1년 ' + fmtWon(annualDiffAC) + '원 차이';
    sub = '공시 ' + cv.totalBrands + '개 브랜드 중 AI 언급은 ' + cv.mentionedBrands + '곳(' + pct1(cv.mentionPct) + '%)뿐 · ' + brand + ' 평균(+' + fmtWon(dA) + '원/월)과 미언급 최저 ' + cBrand + ' ' + cModel + '(' + C.grade + '등급, ' + C.completed_at + ' 공시, +' + fmtWon(dC) + '원/월) 공시 실측 비교';
    title = '제습기 1년 전기요금 실측 | AI 1위 ' + brand + ' 평균 vs 미언급 최저 모델 연 ' + fmtWon(annualDiffAC) + '원 차이 — 한 달 뒤 고지서';
    description = '우리 집 ' + baseKwh + 'kWh 기준 AI 1위 ' + brand + ' ' + itemFull + ' 평균(' + fmt2(aKwh) + 'kWh)은 ' + thresholdPhrase + ' 미언급 최저 모델(' + fmt2(cKwh) + 'kWh)과 1년 ' + fmtWon(annualDiffAC) + '원 차이. 공시 ' + cv.totalBrands + '개 브랜드 중 AI 언급은 ' + cv.mentionedBrands + '곳(' + pct1(cv.mentionPct) + '%)뿐.';
    ogTitle = '우리 집 ' + baseKwh + 'kWh 기준 제습기 고지서: AI 1위 ' + brand + ' 평균 vs 미언급 최저 모델 연 ' + fmtWon(annualDiffAC) + '원 차이';
    ogImageAlt = '제습기 1년 전기요금 실측 — AI 1위 ' + brand + ' 제습기 평균 ' + fmt2(aKwh) + 'kWh vs 미언급 최저 ' + fmt2(cKwh) + 'kWh, 1년 ' + fmtWon(annualDiffAC) + '원 차이 영수증 카드';
    share = '[한 달 뒤 고지서] 우리 집 ' + baseKwh + 'kWh에 AI 1위 ' + brand + ' 제습기(평균 ' + fmt2(aKwh) + 'kWh)를 더하면 ' + shareThreshold + ' 월 +' + fmtWon(dA) + '원, AI가 한 번도 언급 안 한 최저 전력 모델(' + shortBrandName(cBrand) + ' ' + cModel + ', ' + fmt2(cKwh) + 'kWh)과 1년 ' + fmtWon(annualDiffAC) + '원 차이가 납니다.';
  } else if (variant === 'air_purifier') {
    h1 = 'AI 1위 ' + brand + '의 1등급 최저 모델, 자사 평균보다 전력 ' + pct1(pctMore) + '% 더 씀';
    sub = '공시 ' + cv.totalBrands + '개 브랜드 중 AI 언급은 ' + cv.mentionedBrands + '곳(' + pct1(cv.mentionPct) + '%)뿐 · ' + brand + ' 평균(+' + fmtWon(dA) + '원/월)과 자사 최저 ' + B.model + '(' + fmt2(B.monthly_kwh) + 'kWh, ' + B.completed_at + ', +' + fmtWon(dB) + '원/월)는 연간 ' + fmtWon(annualDiffAB) + '원 격차';
    title = '공기청정기 1년 전기요금 실측 | ' + brand + ' 평균 ' + fmt2(aKwh) + 'kWh vs 최근 1등급 최저 ' + fmt2(g1Kwh) + 'kWh 전력 격차 — 한 달 뒤 고지서';
    description = '우리 집 ' + baseKwh + 'kWh 기준 AI 추천 1위 ' + brand + '의 최근 1등급 최저 모델(' + fmt2(g1Kwh) + 'kWh)이 자사 평균(' + fmt2(aKwh) + 'kWh)보다 전력을 ' + pct1(pctMore) + '% 더 씀. 공시 ' + cv.totalBrands + '개 브랜드 중 AI 언급은 ' + cv.mentionedBrands + '곳(' + pct1(cv.mentionPct) + '%)뿐.';
    ogTitle = '우리 집 ' + baseKwh + 'kWh 공기청정기 고지서: AI 1위 ' + brand + ' 평균보다 최근 1등급 최저 모델이 전력 ' + pct1(pctMore) + '% 더 씀';
    ogImageAlt = '공기청정기 1년 전기요금 실측 — 위닉스 평균 ' + fmt2(aKwh) + 'kWh vs 최근 1등급 최저 ' + fmt2(g1Kwh) + 'kWh 전력 ' + pct1(pctMore) + '% 더 씀 영수증 카드';
    share = '[한 달 뒤 고지서] 공기청정기 ' + cv.totalBrands + '개 브랜드 중 AI 언급은 ' + cv.mentionedBrands + '곳뿐. AI 1위 ' + brand + '조차 최근 1등급 최저 모델(' + fmt2(g1Kwh) + 'kWh)이 자사 평균(' + fmt2(aKwh) + 'kWh)보다 전력을 ' + pct1(pctMore) + '% 더 쓰고, 자사 최저 모델(' + fmt2(B.monthly_kwh) + 'kWh)과는 1년 ' + fmtWon(annualDiffAB) + '원 차이입니다.';
  } else {
    h1 = brand + ' 청소기 vs 공시 최저 모델 — 1년 ' + fmtWon(annualDiffAC) + '원 차이, 1등급 ' + gr.grade1Count + '개';
    sub = '공시 ' + cv.totalBrands + '개 브랜드 중 AI 언급은 ' + cv.mentionedBrands + '곳(' + fmtPctTrim(cv.mentionPct) + '%) · ' + brand + ' 평균(+' + fmtWon(dA) + '원/월)과 ' + String(C.completed_at || '').slice(0, 4) + '년 공시 최저 ' + cModel + '(+' + fmtWon(dC) + '원/월) 실측 비교' +
      (rec ? ' (최근 24개월 최저 ' + shortBrandName(rec.brand) + ' ' + rec.model + ' ' + fmt2(rec.monthly_kwh) + 'kWh, +' + fmtWon(recDelta) + '원/월)' : '');
    title = '진공청소기 1년 전기요금 실측 | AI 1위 ' + brand + ' 평균 vs 공시 최저 모델 연 ' + fmtWon(annualDiffAC) + '원 차이 — 한 달 뒤 고지서';
    description = '우리 집 ' + baseKwh + 'kWh 기준 AI 1위 ' + brand + ' 청소기 평균(' + fmt2(aKwh) + 'kWh)은 공시 최저 모델(' + cModel + ', ' + fmt2(cKwh) + 'kWh)과 1년 ' + fmtWon(annualDiffAC) + '원 차이 — 공시 ' + gr.modelCount + '개 모델 중 1등급은 ' + gr.grade1Count + '개.';
    ogTitle = '우리 집 ' + baseKwh + 'kWh 청소기 고지서: AI 1위 ' + brand + ' 평균 vs 공시 최저 모델 연 ' + fmtWon(annualDiffAC) + '원 차이';
    ogImageAlt = '진공청소기 1년 전기요금 실측 — AI 1위 ' + brand + ' 평균 ' + fmt2(aKwh) + 'kWh vs 공시 최저 ' + fmt2(cKwh) + 'kWh, 1년 ' + fmtWon(annualDiffAC) + '원 차이 영수증 카드';
    share = '[한 달 뒤 고지서] 공시 청소기 ' + gr.modelCount + '개 모델 중 1등급은 ' + gr.grade1Count + '개! AI 1위 ' + brand + ' 청소기 평균(' + fmt2(aKwh) + 'kWh, +' + fmtWon(dA) + '원/월)과 공시 최저 모델(' + cModel + ', ' + fmt2(cKwh) + 'kWh, +' + fmtWon(dC) + '원/월)은 1년 고지서 ' + fmtWon(annualDiffAC) + '원 차이입니다.';
  }

  const h1Data = {
    variant, brand, itemKo: itemShort, aKwh, cKwh, cModel, cShortBrand: shortBrandName(cBrand),
    g1Kwh, g1Model, pctMore, modelCount: gr.modelCount, grade1Count: gr.grade1Count,
    mentionedBrands: cv.mentionedBrands, totalBrands: cv.totalBrands, mentionPct: cv.mentionPct
  };
  return { h1, sub, title, description, ogTitle, ogImageAlt, share, heroLead, h1Data,
    annualA, annualB, annualC, annualDiffAC, annualDiffAB, dA, dB, dC, cliffKwh, crossed, remain,
    g1Kwh, g1Model, g1Completed, pctMore, rec, recDelta, brand, itemFull, itemShort };
}

// ── HTML 조각 ────────────────────────────────────────────────────────────────
const INLINE_CSS = `
:root{--paper:#F2EEE5;--paper-2:#E7E1D3;--card:#FBF8F1;--ink:#191C1D;--ink-2:#3B4042;--muted:#565C60;--accent:#C94A26;--accent-dark:#9E3618;--rule:#C9C1AE;--ok:#2F5D3A;--space-xs:8px;--space-sm:12px;--space-md:16px;--space-lg:28px}
html, body { overflow-x: clip; }
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--paper);color:var(--ink);font-family:"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",system-ui,-apple-system,sans-serif;font-size:15px;line-height:1.55}
h1,h2,h3{font-family:Georgia,"Nanum Myeongjo","Noto Serif KR","Noto Serif CJK KR",serif;letter-spacing:-.01em;margin:0}
a{color:var(--accent-dark)}
a.genrank-link{color:var(--accent-dark);text-underline-offset:2px}
.receipt-num, .breakdown dd, .delta-line, .gap-line { font-variant-numeric: tabular-nums; }
input[type="range"], a.genrank-link, summary, .act { min-height: 44px; min-width: 44px; }
input[type="range"]::-webkit-slider-thumb { width: 48px; height: 48px; }
footer { padding-bottom: calc(20px + env(safe-area-inset-bottom)); }
main { padding: 0 var(--space-md); }
.wrap{margin:0 auto;padding:0 var(--space-md) 32px}
.masthead{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 12px;padding:7px 0 6px;border-bottom:2px solid var(--ink)}
.brand{font-family:Georgia,"Nanum Myeongjo","Noto Serif KR",serif;font-weight:700;font-size:19px;line-height:1.2;color:var(--ink);text-decoration:none;letter-spacing:.01em}
.status-line{flex:1 1 100%;margin:0;font-size:12px;line-height:1.4;color:var(--ink-2);font-variant-numeric:tabular-nums}
.status-line .sl-i{display:inline-block}
.prev-badge{display:inline-block;padding:0 5px;border:1px solid var(--accent-dark);color:var(--accent-dark);font-weight:700;font-size:.7rem;line-height:1.35}
.meta{margin:0;font-size:12px;line-height:1.25;color:var(--muted)}
.meta time{color:var(--ink-2)}
.hero{margin-top:0}
h1{font-size:clamp(1.25rem,4.8vw,1.85rem);line-height:1.32;margin:8px 0 4px;text-wrap:balance;overflow-wrap:anywhere}
.sub{margin:0 0 4px;color:var(--ink-2);font-size:.9rem;max-width:70ch}
.target{margin:0;color:var(--muted);font-size:.78rem}
.hero-lead{margin:8px 0 0;font-size:.88rem;font-weight:700;color:var(--ink)}
.revisit{margin:4px 0 0;font-size:.8rem;color:var(--ink-2)}
.revisit a{color:var(--accent-dark)}
.revisit-bar{margin-top:10px;padding:7px 0 0;border-top:1px solid var(--rule);font-size:.8rem;line-height:1.45;color:var(--ink-2)}
.revisit-bar p{margin:0 0 2px}
.revisit-bar a{color:var(--accent-dark);text-underline-offset:2px}
.verdict{margin-top:4px;border:1px solid var(--ink);border-top:4px solid var(--accent-dark);background:var(--card);padding:4px 10px 4px}
.verdict-line{margin:0;font-size:.8rem;line-height:1.35;font-weight:600;font-variant-numeric:tabular-nums}
.verdict-tag{display:inline-block;margin-right:6px;padding:1px 6px;background:var(--accent-dark);color:var(--paper);font-size:.74rem;font-weight:700;letter-spacing:.02em}
.verdict-line[data-verdict="safe"] .verdict-tag{background:var(--ok)}
.verdict-line[data-verdict="already"] .verdict-tag{background:var(--ink-2)}
.verdict-sub{margin:2px 0 0;font-size:.74rem;line-height:1.35;color:var(--ink-2);font-variant-numeric:tabular-nums}
#cliffGaugeSvg{display:block;width:100%;max-width:358px;height:auto;margin:4px auto 0}
.prod-name a{color:inherit;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px}
.combo{margin-top:20px}
.combo h2{font-size:1.06rem;margin:0 0 4px;padding-bottom:4px;border-bottom:2px solid var(--ink)}
.combo-lead{margin:0 0 8px;font-size:.82rem;line-height:1.45;color:var(--ink-2)}
.combo-grid{display:grid;grid-template-columns:1fr;gap:8px}
.combo-col{border:1px solid var(--ink);background:var(--card);padding:9px 11px}
.combo-col.combo-a{border-top:5px solid var(--accent-dark)}
.combo-col.combo-b{border-top:5px solid var(--ok)}
.combo-label{margin:0 0 4px;font-size:.76rem;font-weight:700;line-height:1.35}
.combo-a .combo-label{color:var(--accent-dark)}
.combo-b .combo-label{color:var(--ok)}
.combo-items{list-style:none;margin:0 0 6px;padding:0;font-size:.8rem;line-height:1.5;font-variant-numeric:tabular-nums}
.combo-items li{padding:3px 0;border-top:1px dotted var(--rule);overflow-wrap:anywhere}
.combo-items li:first-child{border-top:0}
.combo-items .ci-kwh{font-weight:700}
.ci-note{margin-left:4px;color:var(--muted);font-size:.7rem}
.combo-sum{margin:0 0 2px;font-size:.86rem;font-variant-numeric:tabular-nums}
.combo-won{margin:0 0 2px;font-size:.92rem;font-variant-numeric:tabular-nums}
.combo-won strong{font-size:1.1rem}
.combo-a .combo-won strong{color:var(--accent-dark)}
.combo-tag{margin:0;font-size:.78rem;font-weight:700}
.combo-tag.is-open{color:var(--accent-dark)}
.combo-gap{margin:8px 0 0;font-size:.82rem;line-height:1.45}
.combo-gap .cg-sub{color:var(--ink-2)}
.combo-note{margin:6px 0 0;font-size:.72rem;line-height:1.4;color:var(--muted)}
#receiptCompareSvg{display:block;width:100%;max-width:358px;height:auto;margin:8px auto 2px}
.acc-og{margin:8px 0 2px}
.acc-og img{display:block;max-width:100%;height:auto;border:1px solid var(--rule)}
.states-note{margin:6px 0 0;font-size:.78rem;color:var(--muted)}
.control{margin-top:12px;padding:10px 12px;border:1px solid var(--rule);background:#F7F4EC}
.kwh-form{margin:0}
.control label{display:block;font-size:.88rem;font-weight:600;line-height:1.3}
.control label strong{font-variant-numeric:tabular-nums}
input[type=range]{-webkit-appearance:none;appearance:none;display:block;width:100%;height:48px;margin:4px 0 0;background:transparent;touch-action:pan-y}
input[type=range]::-webkit-slider-runnable-track{height:8px;background:var(--rule);border:1px solid var(--ink)}
input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:48px;height:48px;margin-top:-21px;background:var(--accent);border:2px solid var(--ink)}
input[type=range]::-moz-range-track{height:8px;background:var(--rule);border:1px solid var(--ink)}
input[type=range]::-moz-range-thumb{width:48px;height:48px;background:var(--accent);border:2px solid var(--ink)}
.ticks{display:flex;justify-content:space-between;font-size:12px;color:var(--muted);margin-top:-4px}
.cliff-note{margin:8px 0 0;font-size:.8rem;color:var(--ink-2)}
.receipt{margin-top:14px}
.receipt-card{border:1px solid var(--ink);border-top:4px solid var(--ink);background:var(--card);padding:8px}
.prod-name{font-size:1.28rem;line-height:1.2;margin:0;overflow-wrap:anywhere}
.rank-badge{margin:0 0 2px;font-size:.84rem;font-weight:700;color:var(--accent-dark);letter-spacing:.01em}
.rank-delta{display:inline-block;margin-left:6px;padding:1px 6px;border:1px solid var(--accent-dark);font-weight:600}
.prod-spec{margin:0 0 4px;color:var(--ink-2);font-size:.84rem;overflow-wrap:anywhere}
.delta-line{margin:0 0 2px;font-size:.96rem;line-height:1.3}
.delta-line strong{font-size:1.32rem;color:var(--accent-dark)}
.annual-line{font-size:.92rem;font-weight:600}
.annual-line strong{font-size:1.08rem}
.bill-flow{font-size:.78rem;color:var(--ink-2);font-weight:400;font-variant-numeric:tabular-nums}
.cliff-tag{display:inline-block;font-size:.76rem;font-weight:700;color:var(--ink);border:1px solid var(--ink);padding:1px 5px;margin-left:4px}
.cliff-tag.is-open{color:var(--accent-dark);border-color:var(--accent-dark)}
.gap-line{margin:0;font-size:.86rem}
.gap-line strong{font-variant-numeric:tabular-nums}
details.bill-accordion{margin-top:10px;border-top:1px dashed var(--rule)}
details.bill-accordion>summary{display:flex;align-items:center;min-height:48px;cursor:pointer;font-weight:600;font-size:.92rem;list-style:none;gap:8px}
details.bill-accordion>summary::-webkit-details-marker{display:none}
details.bill-accordion>summary::before{content:"+";display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border:1px solid var(--ink);font-family:monospace;font-size:15px;line-height:1;flex:none}
details.bill-accordion[open]>summary::before{content:"–"}
.acc-inner{padding:2px 0 8px}
.breakdown{display:grid;grid-template-columns:1fr auto;gap:4px 12px;margin:6px 0 12px;font-size:.86rem;font-variant-numeric:tabular-nums}
.breakdown dt{color:var(--ink-2)}
.breakdown dd{margin:0;text-align:right}
.breakdown .sum{border-top:1px solid var(--rule);padding-top:4px;font-weight:700;color:var(--ink)}
.acc-links{margin:6px 0;font-size:.86rem}
.acc-links a{margin-right:6px}
.acc-note{font-size:.78rem;color:var(--muted);margin:2px 0 10px}
.alt-row{margin:10px 0 4px;padding:8px 10px;border:1px dashed var(--rule);font-size:.84rem}
.alt-row strong{font-variant-numeric:tabular-nums}
.top-list{list-style:none;margin:10px 0 4px;padding:0;font-size:.86rem}
.top-list li{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;padding:7px 0;border-top:1px solid var(--rule)}
.top-list .tl-pos{font-weight:700;font-variant-numeric:tabular-nums;color:var(--accent-dark)}
.top-list .tl-name{overflow-wrap:anywhere}
.top-list .tl-alias{margin-left:4px;font-size:.7rem;font-weight:700;color:var(--accent-dark);font-variant-numeric:tabular-nums}
.top-list .tl-meta{grid-column:2;color:var(--muted);font-size:.78rem;overflow-wrap:anywhere}
.actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.act{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 12px;border:1px solid var(--ink);background:var(--ink);color:var(--paper);font:inherit;font-weight:600;font-size:.86rem;text-decoration:none;cursor:pointer}
.act.ghost{background:transparent;color:var(--ink)}
.toast{min-height:20px;margin:6px 0 0;font-size:.8rem;color:var(--ok)}
section.block{margin-top:24px}
section.block h2{font-size:1.08rem;margin:0 0 8px;padding-bottom:4px;border-bottom:2px solid var(--ink)}
.compare{margin-top:16px}
.compare h2{font-size:1.06rem;margin:0 0 8px;padding-bottom:4px;border-bottom:2px solid var(--ink)}
.compare-grid{display:grid;grid-template-columns:1fr;gap:8px}
.compare-col{border:1px solid var(--ink);background:var(--card);padding:10px 11px}
.compare-col.compare-a{border-top:5px solid var(--accent-dark)}
.compare-label{margin:0 0 4px;font-size:.76rem;font-weight:700;color:var(--accent-dark);line-height:1.35}
.compare-model{margin:0 0 2px;font-size:.94rem;font-weight:700;overflow-wrap:anywhere}
.compare-spec{margin:0;font-size:.78rem;color:var(--ink-2);font-variant-numeric:tabular-nums}
.compare-won{margin:5px 0 0;font-size:1rem;font-variant-numeric:tabular-nums}
.compare-won strong{color:var(--accent-dark);font-size:1.12rem}
.compare-year{margin:0;font-size:.82rem;font-variant-numeric:tabular-nums}
.compare-note{margin:6px 0 0;font-size:.76rem;color:var(--muted)}
.cross-cards{margin-top:22px}
.cross-cards h2{font-size:1.06rem;margin:0 0 8px;padding-bottom:4px;border-bottom:2px solid var(--ink)}
.cross-card{border:1px solid var(--ink);border-top:4px solid var(--accent);background:var(--card);padding:10px 11px;margin:0 0 10px}
.cross-card h3{font-size:.98rem;line-height:1.35;margin:0 0 4px;overflow-wrap:anywhere}
.cross-body{margin:0 0 6px;font-size:.88rem}
.cross-body strong{font-variant-numeric:tabular-nums}
.cross-meta{margin:0;font-size:.74rem;color:var(--muted);overflow-wrap:anywhere}
.mover-list{list-style:none;margin:4px 0 6px;padding:0;font-size:.84rem}
.mover-list li{padding:4px 0;border-top:1px dotted var(--rule);overflow-wrap:anywhere}
.mover-up{color:var(--ok);font-weight:700}
.mover-down{color:var(--accent-dark);font-weight:700}
.facts p,.defense p{ margin:0 0 8px;font-size:.88rem;color:var(--ink-2)}
.facts .fact-idx{display:inline-block;min-width:1.4em;font-weight:700;color:var(--accent-dark)}
.qnav h2{font-size:1.06rem;margin:0 0 6px;padding-bottom:4px;border-bottom:2px solid var(--ink)}
.qnav ul{list-style:none;padding:0;margin:0}
.qnav li{margin:0 0 4px}
.qnav a{display:inline-flex;align-items:center;min-height:44px;font-weight:600}
.qnav a.genrank-link{min-height:44px;font-weight:400;font-size:.8rem}
.hub-links{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:.84rem}
details.presets{margin-top:14px;border:1px solid var(--rule);background:#F7F4EC}
details.presets>summary{display:flex;align-items:center;min-height:48px;padding:0 12px;cursor:pointer;font-weight:600;font-size:.9rem}
details.presets .acc-inner{padding:0 12px 8px}
.share-preview{display:block;margin-top:2px;font-size:.8rem;color:var(--ink-2)}
footer.foot{margin-top:28px;padding-top:12px;border-top:1px solid var(--rule);font-size:.76rem;color:var(--muted)}
footer.foot p{margin:0 0 6px}
footer.foot a{color:var(--ink-2)}
.state-panel{border:1px solid var(--ink);border-left:0;border-top:6px solid var(--accent-dark);background:var(--card);padding:14px 16px;margin:14px 0}
.state-panel h2{margin:0 0 6px;font-size:1.15rem}
.state-panel p{margin:0 0 8px;font-size:.9rem}
.state-code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.78rem;color:var(--muted)}
.state-block{margin-top:22px}
.state-block h2{font-size:1.02rem;border-bottom:2px solid var(--ink);padding-bottom:4px}
.demo-note{font-size:.8rem;color:var(--muted);margin:4px 0 0}
.design-swatches{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 14px}
.swatch{width:104px;padding:8px;border:1px solid var(--ink);font-size:.7rem;font-family:ui-monospace,Menlo,monospace}
.swatch i{display:block;height:26px;margin-bottom:5px;border:1px solid rgba(0,0,0,.15)}
.design-table{width:100%;border-collapse:collapse;font-size:.82rem}
.design-shots{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px;margin:8px 0 10px}
.shot{margin:0}
.shot img{display:block;width:100%;height:auto;border:1px solid var(--ink);background:var(--card)}
.shot figcaption{margin-top:4px;font-size:.76rem;color:var(--ink-2);line-height:1.4}
.ascii-map{margin:8px 0 0;padding:10px;border:1px solid var(--ink);background:var(--card);font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.68rem;line-height:1.45;white-space:pre;overflow-x:auto}
.design-table th,.design-table td{border-bottom:1px solid var(--rule);padding:6px 4px;text-align:left;vertical-align:top}
/* v2.4 금액 역산기 · 아날로그 전력계 · 주홍 도장 · 종이 고지서 PNG */
.bill-form{margin:0 0 3px;padding-bottom:2px;border-bottom:1px solid var(--rule)}
.bill-form label{display:block;font-size:.82rem;font-weight:700;line-height:1.3;color:var(--ink)}
.bill-hint{font-weight:400;color:var(--muted);font-size:.74rem}
.bill-row{display:flex;gap:6px;align-items:stretch;margin-top:4px}
.bill-row input[type=number]{flex:1 1 auto;min-width:0;height:48px;padding:0 10px;border:2px solid var(--ink);background:var(--card);color:var(--ink);font:inherit;font-size:1.1rem;font-weight:700;font-variant-numeric:tabular-nums}
.bill-go{flex:0 0 auto;min-height:48px;padding:0 10px;font-size:.8rem;white-space:nowrap}
.bill-out{margin:4px 0 0;font-size:.84rem;line-height:1.3;font-weight:600;color:var(--ink);font-variant-numeric:tabular-nums}
.bill-out strong{color:var(--accent-dark);font-size:1rem}
.bill-from{display:inline-block;margin-left:2px;padding:0 4px;border:1px solid var(--accent-dark);color:var(--accent-dark);font-size:.72rem;font-weight:700}
.meter-row{display:flex;gap:8px;align-items:stretch;margin-top:4px}
#meterSvg{display:block;width:132px;height:96px;flex:0 0 132px}
.meter-side{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:4px}
.power-btn{width:100%;min-height:48px;padding:4px 8px;font-size:.84rem;line-height:1.25;text-align:center;background:var(--ink);color:var(--paper)}
.power-btn[aria-pressed="true"]{background:var(--accent-dark)}
.meter-readout{margin:0;font-size:.72rem;line-height:1.3;font-weight:600;font-variant-numeric:tabular-nums;color:var(--ink-2)}
.stamp{display:inline-block;align-self:flex-start;margin:0;padding:2px 6px;border:2px double var(--accent-dark);color:var(--accent-dark);font-family:Georgia,"Nanum Myeongjo","Noto Serif KR",serif;font-weight:700;font-size:.8rem;line-height:1.2;transform:rotate(-4deg);letter-spacing:.01em;background:rgba(201,74,38,.06)}
.stamp[data-stamped="1"]{border-width:3px;background:rgba(201,74,38,.14)}
#meterDisc{transform-box:fill-box;transform-origin:center}
.meter-row.is-on #meterDisc{animation:discspin 1.1s linear infinite}
.meter-row.is-on .power-btn{background:var(--accent-dark)}
@keyframes discspin{to{transform:rotate(360deg)}}
@keyframes stampIn{0%{transform:rotate(-4deg) scale(2.6);opacity:0}60%{transform:rotate(-4deg) scale(.9);opacity:1}100%{transform:rotate(-4deg) scale(1);opacity:1}}
.stamp.is-stamped{animation:stampIn .42s cubic-bezier(.2,1.4,.4,1) both}
.png-row{margin-top:8px}
.png-row .act{width:100%}
.reversal{margin:6px 0 4px;padding:6px 8px;border:1px dashed var(--accent-dark);font-size:.84rem;line-height:1.4;background:var(--card)}
.reversal strong{color:var(--accent-dark)}
.rb-visit:empty{display:none}
/* v2.5 — D-day · 에너지효율 라벨 뒤집기 · 바로 할 일 · 살 후보 · 페이지 색인 */
.dday-line{margin:1px 0 0;font-size:.76rem;line-height:1.3;font-weight:600;color:var(--accent-dark);font-variant-numeric:tabular-nums}
.dday-line strong{display:inline-block;margin-right:4px;padding:0 5px;background:var(--accent-dark);color:var(--paper);font-size:.72rem;letter-spacing:.02em}
.lf-inline{display:none;margin:3px 0 0;font-size:.76rem;line-height:1.35;font-weight:700;color:var(--accent-dark);font-variant-numeric:tabular-nums}
body[data-label-flip="1"] .lf-inline{display:block}
.label-flip{margin:8px 0 0;border:1px solid var(--ink);background:var(--paper);padding:8px 10px 6px}
.label-flip .lf-face{display:none}
.label-flip[data-flipped="0"] .lf-front{display:block}
.label-flip[data-flipped="1"] .lf-back{display:block}
.lf-kicker{margin:0;font-size:.74rem;font-weight:700;color:var(--ink-2);letter-spacing:.01em}
.lf-big{margin:1px 0 0;font-family:Georgia,"Nanum Myeongjo","Noto Serif KR",serif;font-size:1.42rem;line-height:1.15;font-weight:700;font-variant-numeric:tabular-nums;color:var(--ink)}
.label-flip[data-flipped="1"] .lf-big{color:var(--accent-dark)}
.lf-sub{margin:2px 0 0;font-size:.76rem;line-height:1.35;color:var(--ink-2)}
.lf-gap{margin:3px 0 0;font-size:.8rem;font-weight:700;color:var(--accent-dark);font-variant-numeric:tabular-nums}
.lf-btn{width:100%;min-height:44px;margin-top:6px;font-size:.82rem}
.next-actions{margin-top:12px;border:2px solid var(--ink);background:var(--card);padding:10px 11px 8px}
.next-actions h2{margin:0 0 8px;padding-bottom:4px;border-bottom:2px solid var(--ink);font-size:1.06rem}
.na-row{padding:6px 0 8px;border-top:1px solid var(--rule)}
.na-row:first-of-type{border-top:0;padding-top:0}
.na-title{margin:0 0 6px;font-size:.9rem;line-height:1.4;font-weight:600}
.na-num{display:inline-block;width:20px;height:20px;line-height:20px;text-align:center;margin-right:4px;background:var(--ink);color:var(--paper);font-family:Georgia,serif;font-size:.8rem;vertical-align:1px}
.na-save{display:inline-block;padding:0 5px;border:1px solid var(--accent-dark);color:var(--accent-dark);font-size:.8rem;font-variant-numeric:tabular-nums}
.na-spec{color:var(--ink-2);font-size:.8rem;font-variant-numeric:tabular-nums}
.na-model-link{color:var(--ink);text-underline-offset:2px}
.na-links{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:0}
.na-links .act{width:100%;min-height:46px;padding:5px 8px;font-size:.82rem;line-height:1.25;text-align:center}
.na-primary{grid-column:1 / -1}
.na-secondary{margin:6px 0 0;font-size:.78rem;line-height:1.4;color:var(--ink-2)}
.na-note{margin:6px 0 0;font-size:.72rem;line-height:1.35;color:var(--muted)}
.na-minor{margin:4px 0 0;font-size:.8rem;line-height:1.4;color:var(--ink-2)}
.na-minor a{display:inline-flex;align-items:center;min-height:44px}
.linkbtn{display:inline-flex;align-items:center;min-height:44px;padding:0;border:0;background:transparent;color:var(--accent-dark);font:inherit;font-weight:600;text-decoration:underline;text-underline-offset:2px;cursor:pointer}
.site-index{margin-top:20px;font-size:.8rem;line-height:1.5}
.site-index h2{font-size:1rem;margin:0 0 6px;padding-bottom:4px;border-bottom:2px solid var(--ink)}
.site-index p{margin:0 0 4px}
.site-index a{margin-right:8px}
.topic-tabs{display:flex;flex-wrap:wrap;gap:0;border-bottom:1px solid var(--rule);font-size:.86rem;font-weight:600}
.topic-tabs a{display:inline-flex;align-items:center;min-height:40px;margin-right:14px;color:var(--ink-2);text-decoration:none;border-bottom:3px solid transparent}
.topic-tabs a[aria-current="page"]{color:var(--ink);border-bottom-color:var(--accent-dark)}
.crumbs{margin:8px 0 4px;font-size:.82rem;color:var(--muted)}
@media (prefers-reduced-motion: reduce){.meter-row.is-on #meterDisc{animation:none}.stamp.is-stamped{animation:none}}
@media (max-width:640px){
  .hero h1{margin-top:8px;margin-bottom:4px}
  .hero-lead{font-size:.86rem;line-height:1.35;margin-top:4px;font-weight:700}
  .sub{font-size:.85rem;line-height:1.5;margin-bottom:2px}
  .target{font-size:.74rem}
  .revisit{font-size:.72rem;line-height:1.3;margin-top:4px}
  .revisit-bar{font-size:.7rem;line-height:1.25;margin-top:3px;padding-top:4px}
  .masthead{padding:4px 0 4px}
  .control{padding:6px 10px}
  .control label{line-height:1.3}
  .cliff-note{font-size:.73rem;line-height:1.35;margin-top:2px}
  .gap-line{font-size:.8rem;line-height:1.35}
  details.bill-accordion{margin-top:8px}
  details.bill-accordion>summary{min-height:44px;line-height:1.25}
  .rank-badge{margin-bottom:2px}
  .prod-spec{margin-bottom:4px}
  .states-note{font-size:.71rem;line-height:1.4;margin-top:4px}
  .control{margin-top:9px;padding:6px 10px}
  .receipt{margin-top:6px}
  .actions{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  .actions .act{width:100%;padding:6px 8px;line-height:1.25;text-align:center}
  .actions .act:nth-child(5){grid-column:1 / -1}
  .verdict{padding:5px 9px 6px}
  .verdict-line{font-size:.8rem;line-height:1.32}
  .verdict-sub{font-size:.73rem;line-height:1.3}
  .dday-line{font-size:.74rem}
  .bill-hint{display:none}
  .bill-form label{font-size:.8rem}
  .bill-row input[type=number]{height:46px;font-size:1.08rem;padding:0 8px}
  .bill-go{min-height:46px;padding:0 8px}
  .meter-row{gap:6px;margin-top:4px}
  #meterSvg{width:124px;height:90px;flex:0 0 124px}
  .power-btn{min-height:46px}
  .breakdown{font-size:.82rem}
  .dday-line{font-size:.72rem;line-height:1.25}
  .lf-big{font-size:1.28rem}
  .label-flip{padding:6px 8px 5px;margin-top:6px}
  .next-actions{padding:8px 9px 6px;margin-top:8px}
  .na-title{font-size:.84rem}
  .na-links .act{min-height:44px;font-size:.78rem}
}
@media (max-width: 390px) { main { padding: 0 var(--space-md); } h1 { font-size: 1.25rem; line-height: 1.28; } .receipt-card { padding: 8px; } #deltaVal { font-size: 1.45rem; } }
@media (min-width: 768px) { body { font-size: 16px; } .compare-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--space-md); } .combo-grid { grid-template-columns: 1fr 1fr; } }
@media (min-width: 1024px) {
  .layout{display:grid;grid-template-columns:45% 55%;column-gap:var(--space-lg);align-items:start}
  .col-left{grid-column:1;grid-row:1}
  .col-right{grid-column:2;grid-row:1}
  .col-wide{grid-column:1 / -1;grid-row:2}
  .col-right>.receipt{margin-top:0}
}
@media (min-width: 1280px) { main { max-width: 1160px; margin: 0 auto; } }
`.trim();

function pageShell(opts) {
  const o = opts || {};
  const origin = o.origin || SITE_ORIGIN;
  const head = [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<title>' + esc(o.title) + '</title>',
    '<meta name="description" content="' + esc(o.description || '') + '">',
    o.canonical ? '<link rel="canonical" href="' + esc(o.canonical) + '">' : '',
    o.noindex ? '<meta name="robots" content="noindex">' : '',
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="한 달 뒤 고지서">',
    '<meta property="og:title" content="' + esc(o.ogTitle || o.title) + '">',
    '<meta property="og:description" content="' + esc(o.ogDescription || o.description || '') + '">',
    o.canonical ? '<meta property="og:url" content="' + esc(o.canonical) + '">' : '',
    o.ogImage ? '<meta property="og:image" content="' + esc(o.ogImage) + '">' : '',
    o.ogImage ? '<meta property="og:image:width" content="1200">' : '',
    o.ogImage ? '<meta property="og:image:height" content="630">' : '',
    o.ogImage ? '<meta property="og:image:type" content="image/png">' : '',
    o.ogImage ? '<meta property="og:image:alt" content="' + esc(o.ogImageAlt || '한 달 뒤 고지서 — AI 추천 가전의 월 추가 전기요금 영수증') + '">' : '',
    o.ogImage ? '<meta name="twitter:card" content="summary_large_image">' : '',
    o.ogImage ? '<meta name="twitter:image" content="' + esc(o.ogImage) + '">' : '',
    o.canonical ? '<meta name="twitter:title" content="' + esc(o.ogTitle || o.title) + '">' : '',
    o.canonical ? '<meta name="twitter:description" content="' + esc(o.twitterDescription || o.description || '') + '">' : '',
    o.jsonld ? (Array.isArray(o.jsonld) ? o.jsonld : [o.jsonld]).map((j) => '<script type="application/ld+json">' + JSON.stringify(j).replace(/</g, '\\u003c') + '</script>').join('\n') : '',
    '<link rel="icon" href="/favicon.svg" type="image/svg+xml">',
    '<link rel="stylesheet" href="/styles/tokens.css">',
    '<link rel="sitemap" type="application/xml" href="/sitemap.xml">',
    '<style>' + INLINE_CSS + '</style>'
  ].filter(Boolean).join('\n');
  return '<!DOCTYPE html>\n<html lang="ko">\n<head>\n' + head + '\n</head>\n<body data-page="' + esc(o.page || '') + '">\n' + o.body + '\n</body>\n</html>\n';
}

function masthead(week, extra) {
  const o = extra || {};
  const pe = EditionCache.peekEdition() || {};
  const edition = o.cacheEdition || pe.edition || week || '';
  const fetchedAt = o.fetchedAt || pe.fetchedAt || '';
  const cacheStatus = o.cacheStatus || pe.cacheStatus || 'HIT';
  const categoryKey = o.categoryKey || null;
  const statusSuffix = cacheStatus === 'STALE_CACHE' ? ' · 오프라인 캐시 기준 ' + esc(edition)
    : cacheStatus === 'REFRESHED_NEW_WEEK' ? ' · 새 주 판 수집됨' : '';
  const statusLine = '<span class="sl-i">출처: GenRank.com</span> · <span class="sl-i"><time datetime="' + esc(edition) + '" data-genrank-week="' + esc(edition) + '">' + esc(edition) + '</time>주 캐시</span> · <span class="sl-i">새 주 자동 갱신 활성</span> · <span class="sl-i">KEA ' + fmtWon(KEA_TOTAL_MODELS) + '모델</span>' + statusSuffix;
  const catLink = categoryKey
    ? '<a class="genrank-link" href="https://www.genrank.com/ko-kr/c/' + encodeURIComponent(categoryKey) + '" target="_blank" rel="noopener noreferrer" data-genrank-link>기준주 ' + esc(edition) + ' 카테고리 ↗</a> · '
    : '';
  return '<header class="masthead wrap-head" data-cache-edition="' + esc(edition) + '" data-fetched-at="' + esc(fetchedAt) + '" data-cache-status="' + esc(cacheStatus) + '">' +
    '<a class="brand" href="/">한 달 뒤 고지서</a>' +
    '<p class="status-line" id="cacheStatusLine">' + statusLine + '</p>' +
    '<p class="meta">' + catLink + '<time datetime="' + WEEK_NOTE_DATE + '">' + Kepco.TARIFF.quarter + '</time></p>' +
    '</header>';
}

function footerHtml(slug) {
  const qlink = slug
    ? ' · <a class="genrank-link" href="https://www.genrank.com/ko-kr/q/' + encodeURIComponent(slug) + '" target="_blank" rel="noopener noreferrer" data-genrank-link>GenRank 질문 원문 /ko-kr/q/' + esc(slug) + ' ↗</a>'
    : '';
  return '<footer class="foot">' +
    '<p>출처: GenRank.com API v2 <code>/runs?language=ko&amp;weeks=1</code> · <code>/questions/{slug}/results</code> (주간 판 캐시 data/genrank-editions/) · 한국전력공사 주택용(저압) 전기요금표(2026년 4분기, 연료비조정 +5.0원/kWh) · 한국에너지공단 효율관리제도 공시(eep.energy.or.kr, ' + esc(KEA.meta.collected_at) + ' 수집 — 제습기 ' + fmtWon(KEA.meta.categories.dehumidifier.models) + '개 · 공기청정기 ' + fmtWon(KEA.meta.categories.air_purifier.models) + '개 · 전기진공청소기 ' + fmtWon(KEA.meta.categories.vacuum.models) + '개 모델).' + qlink + '</p>' +
    '<p>GenRank.com의 공식 발표나 보증이 아니며, 순위나 브랜드를 평가·보증하지 않습니다. · <a href="/states">/states</a> · <a href="/design">/design</a> · <a href="/sitemap.xml">sitemap</a></p>' +
    '</footer>';
}

// ── 상태 패널 (오류/빈 응답/미매칭 공통) ──────────────────────────────────────
const STATE_INFO = {
  TIMEOUT: { en: 'TIMEOUT', title: 'GenRank API 응답이 늦습니다', msg: '응답이 ' + Math.round(GR_TIMEOUT_MS / 1000) + '초 안에 오지 않았습니다. 잠시 뒤 다시 시도해 주세요.', retry: '다시 시도' },
  NETWORK: { en: 'NETWORK', title: 'GenRank API에 연결하지 못했습니다', msg: '네트워크 연결을 확인한 뒤 다시 시도해 주세요.', retry: '다시 시도' },
  UPSTREAM_ERROR: { en: 'UPSTREAM_ERROR', title: 'GenRank API가 5xx를 반환했습니다', msg: 'GenRank 쪽 일시 오류입니다. 잠시 뒤 다시 시도해 주세요.', retry: '다시 시도' },
  RATE_LIMITED: { en: 'RATE_LIMITED', title: '요청 한도를 넘었습니다 (429)', msg: '분당 한도(30회)에 걸렸습니다. 잠시 뒤 다시 시도해 주세요.', retry: '다시 시도' },
  UNAUTHORIZED: { en: 'UNAUTHORIZED', title: 'GenRank API 키가 거부되었습니다', msg: '서버 환경변수 GENRANK_API_KEY 를 확인해 주세요.', retry: '다시 시도' },
  NO_KEY: { en: 'NO_KEY', title: 'GenRank API 키가 서버에 없습니다', msg: '서버 환경변수 GENRANK_API_KEY 를 설정하면 주간 판 응답으로 계산합니다.', retry: '다시 시도' },
  EMPTY: { en: 'EMPTY', title: 'GenRank 응답에 추천 엔티티가 없습니다', msg: '이 질문은 이번 측정 주에 응답이 비어 있습니다. 다른 질문을 골라 보세요.', retry: '다시 시도' },
  NOT_FOUND: { en: 'NOT_FOUND', title: '질문을 찾을 수 없습니다', msg: 'GenRank에 없는 질문 슬러그입니다. 전력 계산이 가능한 가전 질문 3개를 확인해 보세요.', retry: '처음으로' },
  STALE_CACHE: { en: 'STALE_CACHE', title: '오프라인 캐시 기준으로 표시합니다', msg: 'GenRank API에 지금 연결하지 못해 마지막으로 저장한 주간 판(edition)으로 렌더했습니다. 같은 주 안의 숫자는 그대로 유지됩니다.', retry: '다시 시도' }
};

function statePanelHtml(code, extra) {
  const s = STATE_INFO[code] || STATE_INFO.UPSTREAM_ERROR;
  return '<div class="state-panel" data-error-code="' + esc(s.en) + '" data-state="' + esc(code) + '" role="alert">' +
    '<h2>' + esc(s.title) + '</h2><p>' + esc(s.msg) + (extra ? ' ' + esc(extra) : '') + '</p>' +
    '<p class="state-code">code: ' + esc(s.en) + '</p>' +
    '<p><a class="act" href="javascript:location.reload()" data-retry>' + esc(s.retry) + '</a> <a class="act ghost" href="/">기본 질문으로</a></p>' +
    '</div>';
}

function questionNavHtml(currentSlug, kwh, month) {
  const qs = (kwh && kwh !== 360) || (month && month !== 12) ? '?kwh=' + (kwh || 360) + '&month=' + (month || 12) : '';
  return '<nav class="qnav" aria-label="다른 질문"><h2>질문을 바꾸면 전면 재계산</h2><ul>' +
    DEMO_QUESTIONS.map((q) => '<li><a href="/q/' + q.slug + qs + '"' + (q.slug === currentSlug ? ' aria-current="page"' : '') + '>' + esc(q.short) + '</a>' +
      (q.slug === currentSlug ? ' <span class="meta">(지금 보는 질문)</span>' : '') +
      ' <a class="genrank-link" href="https://www.genrank.com/ko-kr/q/' + encodeURIComponent(q.slug) + '" target="_blank" rel="noopener noreferrer" data-genrank-link>/ko-kr/q/' + esc(q.slug) + ' ↗</a></li>').join('') +
    '</ul><p class="hub-links">카테고리 허브: <a href="/c/products-home-air">공기청정기 및 냉난방 가전</a> · <a href="/c/products-home-vacuums">청소기 및 로봇청소기</a> · <a class="genrank-link" href="https://www.genrank.com/ko-kr/c/products-home-air" target="_blank" rel="noopener noreferrer" data-genrank-link>GenRank /ko-kr/c/products-home-air ↗</a> · <a class="genrank-link" href="https://www.genrank.com/ko-kr/c/products-home-vacuums" target="_blank" rel="noopener noreferrer" data-genrank-link>GenRank /ko-kr/c/products-home-vacuums ↗</a></p></nav>';
}

function presetsHtml(slug, shareText, kwh, month) {
  const ogImg = '/og/' + encodeURIComponent(slug) + '.png?kwh=' + (kwh || 360) + '&month=' + (month || 12);
  return '<details class="presets" id="presets"><summary>프리셋 · 다른 질문 링크 3 · 한 줄 공유</summary><div class="acc-inner">' +
    '<p class="acc-links"><strong>프리셋:</strong> ' + PRESETS.map(([label, k, m]) => '<a href="/q/' + encodeURIComponent(slug) + '?kwh=' + k + '&month=' + m + '" data-preset="' + k + '-' + m + '">' + esc(label) + '</a>').join(' · ') + '</p>' +
    '<p class="acc-links"><strong>다른 질문:</strong> ' + DEMO_QUESTIONS.map((q) => '<a href="/q/' + q.slug + '">' + esc(q.short) + '</a>').join(' · ') + '</p>' +
    '<p class="acc-links"><strong>한 줄 공유:</strong> <span id="sharePreview" class="share-preview">' + esc(shareText) + '</span></p>' +
    '<p class="acc-og"><img src="' + esc(ogImg) + '" width="240" height="126" alt="공유할 때 이렇게 보입니다 — 1200×630 공유 카드"></p>' +
    '</div></details>';
}

// ── /q/:slug — 질문 페이지 (SSR) ────────────────────────────────────────────
async function buildQuestionModel(slug, opts) {
  const o = opts || {};
  const month = Kepco.clampMonth(o.month || 12);
  // v2.4 금액 역산기 — ?bill=73220 이면 한전 2026 Q4 요금표로 kWh 를 역산해 그 사용량으로 계산한다(SSR).
  let kwh = clampInt(o.kwh, 150, 600, 360);
  let fromBill = null;
  if (o.bill != null && String(o.bill).trim() !== '') {
    const inv = Kepco.kwhForBill(o.bill, month);
    if (inv) {
      const raw = Math.round(Number(String(o.bill).replace(/[^0-9.]/g, ''))) || 0;
      const ck = clampInt(inv.kwh, 150, 600, 360);
      fromBill = { input: raw, kwh: ck, total: inv.total, diff: inv.diff, outOfRange: inv.kwh !== ck };
      kwh = ck;
    }
  }
  const added = clampFloat(o.added, 0, 3000, 0);
  const weekReq = o.week || null;

  const ed = await EditionCache.ensureEdition();
  if (!ed.ok && ed.code === 'NO_KEY') return { ok: false, code: 'NO_KEY', status: 503 };

  const eq = (ed.ok && ed.questions) ? ed.questions[slug] : null;
  let data = null;
  let prevData = null;
  let statusInfo = ed.ok
    ? { cacheEdition: ed.edition, prevEdition: ed.prevWeek, fetchedAt: ed.fetchedAt, cacheStatus: ed.cacheStatus }
    : { cacheEdition: null, prevEdition: null, fetchedAt: null, cacheStatus: null };

  if (eq && eq.current) {
    // 주간 판(edition) 저장값 사용 — 같은 주 안에서는 숫자가 바뀌지 않음
    if (!weekReq || weekReq === ed.edition) {
      data = eq.current;
      prevData = eq.prev || null;
    } else if (weekReq === ed.prevWeek && eq.prev) {
      data = eq.prev;
      prevData = null;
    } else {
      const res = await grFetch('/questions/' + encodeURIComponent(slug) + '/results?language=ko&week=' + encodeURIComponent(weekReq));
      if (!res.ok) return { ok: false, code: res.code, status: res.status };
      data = res.data || {};
      prevData = null;
    }
  } else {
    // 주간 판에 없는 질문(비데모 슬러그·오류 테스트 슬러그) → 실시간 호출
    const res = await grFetch('/questions/' + encodeURIComponent(slug) + '/results?language=ko' + (weekReq ? '&week=' + encodeURIComponent(weekReq) : ''));
    if (!res.ok) return { ok: false, code: res.code, status: res.status };
    data = res.data || {};
    const ws0 = data.week_start || (data.meta && data.meta.week_start);
    if (ws0 && !weekReq) {
      const pr = await grFetch('/questions/' + encodeURIComponent(slug) + '/results?language=ko&week=' + addDays(ws0, -7));
      if (pr.ok && pr.data) prevData = pr.data;
    }
  }
  if (!data) return { ok: false, code: ed.code || 'UPSTREAM_ERROR', status: ed.status || 502 };

  const responses = data.responses || [];
  if (!responses.length) return { ok: false, code: 'EMPTY', status: 200, data };
  const weekStart = data.week_start || (data.meta && data.meta.week_start) || null;
  const questionText = (data.question && data.question.text) || slug;
  const ranking = rankEntities(data);
  if (!ranking.rows.length) return { ok: false, code: 'EMPTY', status: 200, data };
  const prevRanking = (prevData && (prevData.responses || []).length) ? rankEntities(prevData) : null;
  const prevPositions = {};
  if (prevRanking) for (const r of prevRanking.rows) prevPositions[r.id || r.slug || r.name] = r.pos;
  const top = ranking.rows[0];
  const prevPos = prevPositions[top.id || top.slug || top.name] != null ? prevPositions[top.id || top.slug || top.name] : null;

  const keaCat = keaCategoryForSlug(slug);
  const match = keaCat ? matchKea(top.name, keaCat) : null;
  const spec = match ? matchSpec(match) : null;
  const d4 = cells4wFor(data, top.id);

  const baseKwh = kwh + added;
  const delta = spec ? Kepco.deltaForProduct(baseKwh, spec.monthly_kwh, month) : null;
  const B = match ? bModelFor(match) : null;
  const C = keaCat ? pickLowestModel(keaCat) : null;
  const deltaB = B ? Kepco.deltaForProduct(baseKwh, B.monthly_kwh, month) : null;
  const deltaC = C ? Kepco.deltaForProduct(baseKwh, C.monthly_kwh, month) : null;
  const cross = (keaCat && delta) ? computeCrossStats(ranking, prevRanking, keaCat) : null;
  if (cross) {
    for (const mv of cross.movers) {
      const mm = keaCat ? matchKea(mv.name, keaCat) : null;
      const sp2 = mm ? matchSpec(mm) : null;
      const dd = sp2 ? Kepco.deltaForProduct(baseKwh, sp2.monthly_kwh, month) : null;
      mv.kea = sp2 ? { monthly_kwh: sp2.monthly_kwh, badge: sp2.badge, delta: dd.deltaBill } : null;
      mv.genrankUrl = 'https://www.genrank.com/ko-kr/e/' + encodeURIComponent(mv.slug || '');
    }
  }

  // v2.4 직전 판 1위 → 이번 주 1위 교체 시 고지서 델타 (주간 1위 교체 델타 배지)
  let swap = null;
  if (prevRanking && prevRanking.rows.length && keaCat) {
    const prevTop = prevRanking.rows[0];
    const pm = matchKea(prevTop.name, keaCat);
    const pspec = pm ? matchSpec(pm) : null;
    if (pspec && delta) {
      const pdelta = Kepco.deltaForProduct(baseKwh, pspec.monthly_kwh, month).deltaBill;
      swap = {
        prevName: prevTop.name, prevKwh: pspec.monthly_kwh, prevDelta: pdelta,
        curName: top.name, curKwh: spec ? spec.monthly_kwh : null, curDelta: delta.deltaBill,
        diff: delta.deltaBill - pdelta, sameEntity: prevTop.id === top.id
      };
    }
  }

  // 상위 5개: 각각 KEA 매칭 → 월 추가 청구액
  const top5 = ranking.rows.slice(0, 5).map((r) => {
    const m = keaCat ? matchKea(r.name, keaCat) : null;
    const sp = m ? matchSpec(m) : null;
    const dd = sp ? Kepco.deltaForProduct(baseKwh, sp.monthly_kwh, month) : null;
    return { pos: r.pos, name: r.name, slug: r.slug, id: r.id, rank1: r.rank1, models: r.models, avgRank: r.avgRank,
      match: m ? { method: m.method, badge: sp.badge } : null, spec: sp, delta: dd ? dd.deltaBill : null };
  });

  const categoryKey = (data.question && Array.isArray(data.question.categories) && data.question.categories[0]) || (DEMO_BY_SLUG[slug] && DEMO_BY_SLUG[slug].category) || null;
  const copy = (spec && delta && cross) ? buildQuestionCopy({ keaCat, top, match, spec, delta, B, C, deltaB, deltaC, cross, baseKwh, month }) : null;

  let moversAll = [];
  if (ed.ok && ed.questions) {
    moversAll = computeMoversAll(ed).map((row) => {
      const q = DEMO_BY_SLUG[row.slug];
      return Object.assign({}, row, q ? { kea: q.kea, category: q.category } : {});
    });
  }

  // v2.3 AI 추천 3종 세트 vs KEA 효율 상위 3종 세트 (GenRank 3질문 응답 × KEA 공시 × 한전 누진표)
  const combo = buildComboModel(ed);
  const comboCalc = computeComboCalc(combo, baseKwh, month);

  return { ok: true, slug, kwh, added, month, baseKwh, fromBill, weekStart, questionText, ranking, top, prevPos, prevPositions, prevTop: (prevRanking && prevRanking.rows[0]) ? prevRanking.rows[0] : null, swap,
    keaCat, match, spec, delta, alt: B, B, C, deltaB, deltaC, d4, top5, data, cross, movers: cross ? cross.movers : [],
    moversAll, copy, statusInfo, categoryKey, edition: ed.ok ? ed : null, combo, comboCalc };
}

// ── v2.3 AI 추천 3종 조합 vs KEA 효율 상위 3종 조합 ─────────────────────────
// AI 추천 세트: GenRank 3개 질문 각각의 추천 1위 브랜드 공시 평균 전력 합산 (63.79kWh)
// KEA 효율 세트: 한국에너지공단 공시 각 품목 최저 전력 모델 합산 (22.39kWh)
const COMBO_SLUGS = ['home-air-best-humidity', 'air-purifiers-offer-value-money-ko', 'home-vacuums-best-general'];
const TIER_RATE_AFTER = { 2: '258원/kWh', 3: '363원/kWh' };

function buildComboModel(ed) {
  if (!ed || !ed.ok || !ed.questions) return null;
  const items = [];
  for (const slug of COMBO_SLUGS) {
    const eq = ed.questions[slug];
    if (!eq || !eq.current) return null;
    const ranking = rankEntities(eq.current);
    if (!ranking.rows.length) return null;
    const top = ranking.rows[0];
    const cat = keaCategoryForSlug(slug);
    const match = matchKea(top.name, cat);
    const spec = match ? matchSpec(match) : null;
    if (!spec) return null;
    const C = pickLowestModel(cat);
    if (!C) return null;
    // 이 질문 응답이 실제로 언급한 KEA 브랜드 집합 (겹침 매칭 포함)
    const mentioned = {};
    for (const r of ranking.rows) {
      const mm = matchKea(r.name, cat);
      if (!mm) continue;
      const key = mm.method === 'brand' ? mm.brand : (mm.model && mm.model.brand);
      if (key && !mentioned[key]) mentioned[key] = { slug: r.slug, name: r.name };
    }
    items.push({
      slug, cat, ko: KEA_CAT_KO[cat], topName: top.name, topSlug: top.slug,
      brand: match.method === 'brand' ? match.brand : top.name,
      aKwh: spec.monthly_kwh, aSample: spec.sampleCount,
      cModel: C.model, cBrand: C.brand, cKwh: C.monthly_kwh, cGrade: C.grade, cCompletedAt: C.completed_at, cNo: C.no,
      cMentioned: !!mentioned[C.brand], cEntitySlug: mentioned[C.brand] ? mentioned[C.brand].slug : null, cEntityName: mentioned[C.brand] ? mentioned[C.brand].name : null
    });
  }
  const aiKwh = round2(items.reduce((s, x) => s + x.aKwh, 0));
  const keaKwh = round2(items.reduce((s, x) => s + x.cKwh, 0));
  return { items, aiKwh, keaKwh };
}

function computeComboCalc(combo, baseKwh, month) {
  if (!combo) return null;
  const dAI = Kepco.deltaForProduct(baseKwh, combo.aiKwh, month);
  const dKEA = Kepco.deltaForProduct(baseKwh, combo.keaKwh, month);
  const sep = combo.items.map((it) => Kepco.deltaForProduct(baseKwh, it.aKwh, month).deltaBill);
  const sepSum = sep.reduce((s, v) => s + v, 0);
  return {
    dAI, dKEA, sep, sepSum,
    cliffExtra: dAI.deltaBill - sepSum,
    cliffExtraAnnual: (dAI.deltaBill - sepSum) * 12,
    diffMonth: dAI.deltaBill - dKEA.deltaBill,
    diffAnnual: (dAI.deltaBill - dKEA.deltaBill) * 12
  };
}

function tierAfterLabel(tierAfter) {
  if (tierAfter === 4) return '4구간 슈퍼유저 847원/kWh';
  return tierAfter + '구간 ' + (TIER_RATE_AFTER[tierAfter] || '363원/kWh');
}

function comboVerdictText(combo, cc) {
  const dAI = cc.dAI, dKEA = cc.dKEA;
  const aiAfter = dAI.after.kwh, keaAfter = dKEA.after.kwh;
  const keaTail = 'KEA 효율 3종 ' + keaAfter + 'kWh' +
    ((dKEA.crossedCliff && dKEA.cliff) ? ' 돌파' : ' · ' + dKEA.tierAfter + '구간 유지') +
    ' · 1년 차이 ' + fmtWon(cc.diffAnnual) + '원';
  if (dAI.crossedCliff && dAI.cliff) {
    return {
      state: 'crossed', tag: '판정: 넘음',
      text: 'AI 추천 가전 3종 조합 ' + fmt2(combo.aiKwh) + 'kWh를 그대로 들이면 ' + aiAfter + 'kWh — ' + fmtWon(dAI.cliff.kwh) + 'kWh 누진 절벽 돌파(+1단계, ' + tierAfterLabel(dAI.tierAfter) + ')',
      sub: keaTail
    };
  }
  if (dAI.before.tier >= 3) {
    const rate = dAI.before.tier === 4 ? '슈퍼유저 847원/kWh' : '3구간 363원/kWh';
    return {
      state: 'already', tag: '판정: 이미 ' + (dAI.before.tier === 4 ? '4구간' : '3구간'),
      text: '이미 ' + rate + ' — AI 추천 가전 3종 조합 ' + fmt2(combo.aiKwh) + 'kWh로 ' + aiAfter + 'kWh',
      sub: keaTail
    };
  }
  return {
    state: 'safe', tag: '판정: 안 넘음',
    text: 'AI 추천 가전 3종 조합 ' + fmt2(combo.aiKwh) + 'kWh를 더해도 ' + aiAfter + 'kWh — ' + (dAI.remainingToCliff > 0 ? (fmtWon(dAI.cliff.kwh) + 'kWh 누진 절벽까지 ' + dAI.remainingToCliff + 'kWh 남음') : (fmtWon(dAI.cliff.kwh) + 'kWh 절벽선에 딱 걸림(돌파 직전)')),
    sub: keaTail
  };
}

function formatGrade(spec) { return spec.gradeText; }

function crossCoverageText(model) {
  const cv = model.cross.coverage;
  const ko = KEA_CAT_KO[model.keaCat];
  const lu = cv.lowestUnmentionedBrand;
  return '공시 ' + cv.totalBrands + '개 ' + ko + ' 브랜드 중 GenRank ' + esc(model.weekStart) + ' 응답 ' + model.ranking.totalModels + '개 모델이 언급한 브랜드는 ' + cv.mentionedBrands + '곳(' + fmtPctTrim(cv.mentionPct) + '%)뿐입니다. 모델 3개 이상인 ' + cv.unmentionedN3 + '개 브랜드는 0회 언급이고 그중 공시 평균 전력이 가장 낮은 곳은 ' + (lu ? esc(lu.brand) + ' ' + fmtKwhShort(lu.monthly_kwh) + 'kWh(' + lu.sample_count + '개 모델)' : '-') + '입니다.';
}

function crossGradeText(model) {
  const gr = model.cross.grade;
  if (gr.grade1Count === 0) {
    const bmin = gr.brandAvgMin, bmax = gr.brandAvgMax;
    return KEA_CAT_KO[model.keaCat] + ' ' + gr.modelCount + '개 모델 중 1등급은 0개입니다. 브랜드 평균은 ' + (bmin ? bmin.brand + ' ' + fmtKwh(bmin.monthly_kwh) : '-') + ' ~ ' + (bmax ? bmax.brand + ' ' + fmtKwh(bmax.monthly_kwh) : '-') + 'kWh로 ' + fmtNum(gr.brandAvgRatio, 2) + '배, 개별 모델은 ' + fmtKwh(gr.lowestModel.monthly_kwh) + '~' + fmtKwh(gr.grade1Max != null ? gr.grade1Max : 9.38) + 'kWh로 ' + fmtNum(gr.modelRatio, 2) + '배 차이입니다.';
  }
  let t = KEA_CAT_KO[model.keaCat] + ' 1등급 ' + gr.grade1Count + '개 모델의 월 전력량은 ' + fmtKwh(gr.grade1Min) + '~' + fmtKwh(gr.grade1Max) + 'kWh로 ' + Math.round(gr.grade1Ratio) + '배 차이입니다. 5등급 ' + gr.grade5Count + '개 중 ' + gr.grade5Below + '개(' + pct1(gr.grade5BelowShare) + '%)가 1등급 중간값 ' + fmt2(gr.grade1Median) + 'kWh보다 전력을 덜 씁니다.';
  if (model.copy && model.copy.h1Data.variant === 'air_purifier') {
    t += ' GenRank 1위 ' + model.copy.brand + '의 최근 1등급 최저 모델 ' + model.copy.g1Model + '(' + fmt2(model.copy.g1Kwh) + 'kWh)는 자사 평균 ' + fmt2(model.copy.h1Data.aKwh) + 'kWh보다 전력을 ' + pct1(model.copy.pctMore) + '% 더 씁니다.';
  }
  return t;
}

// ── v2.3 인라인 SVG ①: 누진구간 절벽 게이지 (358×64) ─────────────────────────
function gaugeX(kwh) {
  const k = Math.max(150, Math.min(600, Number(kwh) || 150));
  return Math.round((16 + (k - 150) * (326 / 450)) * 10) / 10;
}
function cliffGaugeSvg(combo, cc, baseKwh, month) {
  const isSummer = (month === 7 || month === 8);
  const t1 = isSummer ? 300 : 200;
  const t2 = isSummer ? 450 : 400;
  const season = isSummer ? '7~8월' : month + '월';
  const x1 = gaugeX(t1), x2 = gaugeX(t2);
  const xB = gaugeX(baseKwh), xK = gaugeX(cc.dKEA.after.kwh), xA = gaugeX(cc.dAI.after.kwh);
  const crossed = !!(cc.dAI.crossedCliff && cc.dAI.cliff);
  const r2 = (v) => Math.round(v * 10) / 10;
  const xMin = Math.min(xB, xK), xMax = Math.max(xB, xK);
  const b1 = r2(Math.max(0, xMin - 16));
  const b2 = r2(Math.max(0, xMax - xMin));
  const b3 = r2(Math.max(0, xA - xMax));
  return '<svg id="cliffGaugeSvg" viewBox="0 0 358 64" role="img" aria-labelledby="gaugeTitle gaugeDesc" data-crossed="' + (crossed ? '1' : '0') + '">' +
    '<title id="gaugeTitle">누진구간 절벽 게이지 — ' + esc(season) + ' 기준 ' + t1 + '/' + t2 + 'kWh</title>' +
    '<desc id="gaugeDesc">150~600kWh 축. 기준 ' + baseKwh + 'kWh에서 KEA 효율 3종 ' + cc.dKEA.after.kwh + 'kWh, AI 추천 3종 ' + cc.dAI.after.kwh + 'kWh. ' + fmtWon(t2) + 'kWh 절벽에서 세후 363원/kWh로 단가가 오릅니다.</desc>' +
    '<rect x="0.5" y="0.5" width="357" height="63" fill="#FBF8F1" stroke="#191C1D"></rect>' +
    '<text x="10" y="12" font-size="11" font-weight="700" fill="#3B4042">누진구간 절벽 게이지 · ' + esc(season) + ' 기준 ' + t1 + '/' + t2 + 'kWh</text>' +
    '<text id="gLegendBase" x="16" y="24" font-size="11" fill="#3B4042">■ ' + baseKwh + ' 기준</text>' +
    '<text id="gLegendKea" x="150" y="24" font-size="11" fill="#2F5D3A">■ KEA ' + cc.dKEA.after.kwh + '</text>' +
    '<text id="gLegendAi" x="250" y="24" font-size="11" font-weight="700" fill="#9E3618">■ AI ' + cc.dAI.after.kwh + (crossed ? ' 돌파' : '') + '</text>' +
    '<rect x="16" y="30" width="326" height="12" fill="#E7E1D3" stroke="#191C1D" stroke-width="1"></rect>' +
    '<rect x="' + x1 + '" y="30" width="' + r2(x2 - x1) + '" height="12" fill="#C9C1AE"></rect>' +
    '<rect x="' + x2 + '" y="30" width="' + r2(342 - x2) + '" height="12" fill="#E8D5CC"></rect>' +
    '<rect id="gBaseBar" x="16" y="30" width="' + b1 + '" height="12" fill="#3B4042"></rect>' +
    '<rect id="gKeaBar" x="' + xMin + '" y="30" width="' + b2 + '" height="12" fill="#2F5D3A"></rect>' +
    '<rect id="gAiBar" x="' + xMax + '" y="30" width="' + b3 + '" height="12" fill="#C94A26"></rect>' +
    '<line x1="' + x1 + '" x2="' + x1 + '" y1="27" y2="46" stroke="#565C60" stroke-width="1" stroke-dasharray="3 2"></line>' +
    '<line x1="' + x2 + '" x2="' + x2 + '" y1="26" y2="46" stroke="#9E3618" stroke-width="2"></line>' +
    '<text x="16" y="58" font-size="11" fill="#565C60">150</text>' +
    '<text x="' + x1 + '" y="58" font-size="11" fill="#565C60" text-anchor="middle">' + t1 + '</text>' +
    '<text x="' + x2 + '" y="58" font-size="11" font-weight="700" fill="#9E3618" text-anchor="middle">' + t2 + ' 절벽</text>' +
    '<text x="342" y="58" font-size="11" fill="#565C60" text-anchor="end">600</text>' +
    '</svg>';
}

// ── v2.4 인라인 SVG ③: 아날로그 전력계 (132×96) — [AI 1위 가전 켜기] 스위치 + 회전 원반 + 주홍 도장 ──
function meterAngleFor(kwh) {
  const k = Math.max(150, Math.min(600, Number(kwh) || 150));
  return Math.round((-120 + (k - 150) * (240 / 450)) * 10) / 10;
}
function analogMeterSvg(m) {
  const { baseKwh, month, delta, spec, copy } = m;
  const isSummer = (month === 7 || month === 8);
  const t1 = isSummer ? 300 : 200;
  const t2 = isSummer ? 450 : 400;
  const after = delta.after.kwh;
  const crossed = !!(delta.crossedCliff && delta.cliff);
  const cx = 48, cy = 50, r = 26;
  const pt = (kwh, rad) => {
    const a = meterAngleFor(kwh) * Math.PI / 180;
    return [Math.round((cx + rad * Math.sin(a)) * 10) / 10, Math.round((cy - rad * Math.cos(a)) * 10) / 10];
  };
  const ticks = [150, 200, 300, 400, 500, 600].map((k) => {
    const [x1, y1] = pt(k, 21), [x2, y2] = pt(k, 26);
    const major = (k === t1 || k === t2);
    const col = (k === t2) ? '#9E3618' : '#3B4042';
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + col + '" stroke-width="' + (k === t2 ? 2 : (major ? 1.5 : 1)) + '"></line>';
  }).join('');
  const [arcX0, arcY0] = pt(150, r), [arcX1, arcY1] = pt(600, r);
  const ang = meterAngleFor(baseKwh);
  return '<svg id="meterSvg" viewBox="0 0 132 96" role="img" aria-labelledby="meterTitle meterDesc" data-base="' + baseKwh + '" data-after="' + after + '" data-cliff="' + t2 + '" data-crossed="' + (crossed ? '1' : '0') + '">' +
    '<title id="meterTitle">아날로그 전력계 — ' + baseKwh + 'kWh에서 AI 1위 ' + esc(copy.brand) + ' ' + esc(copy.itemShort) + '(' + fmt2(spec.monthly_kwh) + 'kWh)를 켜면 ' + after + 'kWh' + (crossed ? ', ' + t2 + 'kWh 누진 절벽 돌파' : '') + '</title>' +
    '<desc id="meterDesc">원형 눈금 150~600kWh. 기준 바늘 ' + baseKwh + 'kWh, 스위치를 켜면 원반이 돌며 바늘이 ' + after + 'kWh로 이동합니다. ' + t2 + 'kWh 절벽을 넘으면 주홍 도장이 찍힙니다.</desc>' +
    '<rect x="0.5" y="0.5" width="131" height="95" fill="#F2EEE5" stroke="#191C1D"></rect>' +
    '<path d="M ' + arcX0 + ' ' + arcY0 + ' A ' + r + ' ' + r + ' 0 1 1 ' + arcX1 + ' ' + arcY1 + '" fill="none" stroke="#191C1D" stroke-width="2"></path>' +
    ticks +
    '<text x="2" y="73" font-size="11" fill="#565C60">150</text>' +
    '<text x="62" y="73" font-size="11" fill="#565C60">600</text>' +
    '<text x="48" y="17" font-size="11" font-weight="700" fill="#9E3618" text-anchor="middle">' + t2 + ' 절벽</text>' +
    '<g id="meterNeedle" transform="rotate(' + ang + ' ' + cx + ' ' + cy + ')"><line x1="' + cx + '" y1="' + cy + '" x2="' + cx + '" y2="' + (cy - 22) + '" stroke="#9E3618" stroke-width="2.4"></line></g>' +
    '<circle cx="' + cx + '" cy="' + cy + '" r="3" fill="#191C1D"></circle>' +
    '<circle cx="106" cy="52" r="11" fill="#E7E1D3" stroke="#191C1D"></circle>' +
    '<g id="meterDisc"><line x1="95" y1="52" x2="117" y2="52" stroke="#191C1D" stroke-width="1.5"></line><line x1="106" y1="41" x2="106" y2="63" stroke="#191C1D" stroke-width="1.5"></line></g>' +
    '<text x="106" y="86" font-size="11" fill="#565C60" text-anchor="middle">원반</text>' +
    '</svg>';
}

// ── v2.3 인라인 SVG ②: 1년 고지서 막대 비교 (358×104) ─────────────────────────
function receiptCompareSvg(combo, cc, baseKwh, month) {
  const aiAnnual = cc.dAI.deltaBill * 12;
  const keaAnnual = cc.dKEA.deltaBill * 12;
  const maxA = Math.max(aiAnnual, keaAnnual, 1);
  const wAi = Math.round(204 * aiAnnual / maxA * 10) / 10;
  const wKea = Math.round(204 * keaAnnual / maxA * 10) / 10;
  const gap = Math.abs(aiAnnual - keaAnnual);
  return '<svg id="receiptCompareSvg" viewBox="0 0 358 98" role="img" aria-labelledby="rcTitle rcDesc" data-diff="' + gap + '">' +
    '<title id="rcTitle">1년 고지서 막대 비교 — AI 추천 3종 vs KEA 효율 3종 (' + baseKwh + 'kWh · ' + month + '월)</title>' +
    '<desc id="rcDesc">1년 고지서 막대 비교 — AI 추천 3종 월 +' + fmtWon(cc.dAI.deltaBill) + '원(연 ' + fmtWon(aiAnnual) + '원) vs KEA 효율 상위 3종 월 +' + fmtWon(cc.dKEA.deltaBill) + '원(연 ' + fmtWon(keaAnnual) + '원), 1년 차이 ' + fmtWon(gap) + '원</desc>' +
    '<rect x="0.5" y="0.5" width="357" height="97" fill="#FBF8F1" stroke="#191C1D"></rect>' +
    '<text id="rcHead" x="10" y="15" font-size="11" font-weight="700" fill="#3B4042">1년 고지서 막대 비교 (' + baseKwh + 'kWh · ' + month + '월)</text>' +
    '<text id="rcGapText" x="348" y="15" font-size="11" font-weight="700" fill="#9E3618" text-anchor="end">차이 ' + fmtWon(gap) + '원</text>' +
    '<line x1="96" x2="96" y1="20" y2="80" stroke="#C9C1AE" stroke-width="1"></line>' +
    '<line x1="198" x2="198" y1="20" y2="80" stroke="#C9C1AE" stroke-width="1" stroke-dasharray="3 2"></line>' +
    '<line x1="300" x2="300" y1="20" y2="80" stroke="#C9C1AE" stroke-width="1" stroke-dasharray="3 2"></line>' +
    '<text x="10" y="37" font-size="11" font-weight="700" fill="#9E3618">AI 추천 3종</text>' +
    '<rect id="rcAiBar" x="96" y="24" width="' + wAi + '" height="16" fill="#C94A26" stroke="#191C1D"></rect>' +
    '<text id="rcAiText" x="96" y="54" font-size="11" fill="#9E3618">월 +' + fmtWon(cc.dAI.deltaBill) + '원 · 연 ' + fmtWon(aiAnnual) + '원</text>' +
    '<text x="10" y="77" font-size="11" font-weight="700" fill="#2F5D3A">KEA 효율 3종</text>' +
    '<rect id="rcKeaBar" x="96" y="64" width="' + wKea + '" height="16" fill="#2F5D3A" stroke="#191C1D"></rect>' +
    '<text id="rcKeaText" x="96" y="94" font-size="11" fill="#191C1D">월 +' + fmtWon(cc.dKEA.deltaBill) + '원 · 연 ' + fmtWon(keaAnnual) + '원</text>' +
    '</svg>';
}

// ── v2.3 #combo: AI 추천 3종 세트 vs KEA 효율 상위 3종 세트 — 1개월·1년 고지서 2장 대조 ──
function comboSectionHtml(combo, cc, baseKwh, month, dA) {
  const dAI = cc.dAI, dKEA = cc.dKEA;
  const isSummer = (month === 7 || month === 8);
  const t2 = isSummer ? 450 : 400;
  const aCross = !!(dAI.crossedCliff && dAI.cliff);
  const kCross = !!(dKEA.crossedCliff && dKEA.cliff);
  const signed = (v) => (v >= 0 ? '+' : '−') + fmtWon(Math.abs(v));
  const aiRows = combo.items.map((it) =>
    '<li data-combo-row="' + esc(it.slug) + '"><span class="ci-cat">' + esc(it.ko) + '</span> ' +
    '<a class="genrank-link" href="https://www.genrank.com/ko-kr/e/' + encodeURIComponent(it.topSlug || '') + '" target="_blank" rel="noopener noreferrer" data-genrank-link>' + esc(it.topName) + '</a>' +
    ' <span class="ci-kwh">' + fmt2(it.aKwh) + 'kWh</span></li>').join('');
  const keaRows = combo.items.map((it) => {
    const keaHref = 'https://eep.energy.or.kr/certification/certi_view_' + KEA_ITEM_NO[it.cat] + '.aspx?no=' + encodeURIComponent(it.cNo || '');
    const entLink = (it.cMentioned && it.cEntitySlug)
      ? ' <a class="genrank-link" href="https://www.genrank.com/ko-kr/e/' + encodeURIComponent(it.cEntitySlug) + '" target="_blank" rel="noopener noreferrer" data-genrank-link>' + esc(it.cEntityName || it.cBrand) + '</a>'
      : '';
    return '<li data-combo-row="' + esc(it.slug) + '"><span class="ci-cat">' + esc(it.ko) + '</span> ' + esc(it.cBrand) + ' ' + esc(it.cModel) + ' <span class="ci-kwh">' + fmt2(it.cKwh) + 'kWh</span>' + entLink +
      ' <span class="ci-note">' + (it.cMentioned ? 'AI 언급' : 'GenRank 0회 언급') + ' · <a href="' + keaHref + '" target="_blank" rel="noopener noreferrer">KEA 공시 원문</a></span></li>';
  }).join('');
  const atag = aCross
    ? '[' + fmtWon(dAI.cliff.kwh) + 'kWh 누진 ' + (dAI.tierAfter === 4 ? '슈퍼유저' : dAI.tierAfter + '구간') + ' 돌파]'
    : (dAI.before.tier >= 3 ? '[이미 ' + (dAI.before.tier === 4 ? '4구간' : '3구간') + ']' : '[절벽까지 ' + dAI.remainingToCliff + 'kWh]');
  const ktag = kCross
    ? '[' + fmtWon(dKEA.cliff.kwh) + 'kWh 누진 ' + (dKEA.tierAfter === 4 ? '슈퍼유저' : dKEA.tierAfter + '구간') + ' 돌파]'
    : '[' + dKEA.tierAfter + '구간 유지 · ' + fmtWon(t2) + '까지 ' + dKEA.remainingToCliff + 'kWh]';
  const lead = '질문 1개 가전만 더할 때(+' + fmtWon(dA) + '원/월)와 달리, 세 품목(제습기·공기청정기·청소기)을 AI 1위로 통일해 한 고지서에 합산하면 +' + fmt2(combo.aiKwh) + 'kWh = ' + dAI.after.kwh + 'kWh — ' +
    (aCross ? fmtWon(dAI.cliff.kwh) + 'kWh 누진 절벽을 넘습니다.' : '절벽까지 ' + dAI.remainingToCliff + 'kWh 남습니다.');
  return '<section class="combo" id="combo" aria-label="AI 추천 3종 세트 vs KEA 효율 상위 3종 세트 1개월·1년 고지서 대조">' +
    '<h2>AI 추천 3종 세트 vs KEA 효율 상위 3종 세트 — 1개월·1년 고지서 2장 대조</h2>' +
    '<p class="combo-lead">' + esc(lead) + '</p>' +
    cliffGaugeSvg(combo, cc, baseKwh, month) +
    '<div class="combo-grid">' +
    '<article class="combo-col combo-a" data-combo="ai">' +
    '<p class="combo-label">A. AI 추천 3종 세트 — GenRank 3질문 1위 브랜드 공시 평균</p>' +
    '<ul class="combo-items">' + aiRows + '</ul>' +
    '<p class="combo-sum">합산 <strong id="comboAikwh">+' + fmt2(combo.aiKwh) + 'kWh</strong> → <strong id="comboAafter">' + dAI.after.kwh + 'kWh</strong></p>' +
    '<p class="combo-won"><strong id="comboAdelta">+' + fmtWon(dAI.deltaBill) + '원/월</strong> · 연 <span id="comboAannual">' + fmtWon(dAI.deltaBill * 12) + '원</span></p>' +
    '<p class="combo-tag' + (aCross ? ' is-open' : '') + '" id="comboAtag">' + esc(atag) + '</p>' +
    '</article>' +
    '<article class="combo-col combo-b" data-combo="kea">' +
    '<p class="combo-label">B. KEA 효율 상위 3종 세트 — 품목별 최저 전력 모델</p>' +
    '<ul class="combo-items">' + keaRows + '</ul>' +
    '<p class="combo-sum">합산 <strong id="comboKikwh">+' + fmt2(combo.keaKwh) + 'kWh</strong> → <strong id="comboKafter">' + dKEA.after.kwh + 'kWh</strong></p>' +
    '<p class="combo-won"><strong id="comboKdelta">+' + fmtWon(dKEA.deltaBill) + '원/월</strong> · 연 <span id="comboKannual">' + fmtWon(dKEA.deltaBill * 12) + '원</span></p>' +
    '<p class="combo-tag" id="comboKtag">' + esc(ktag) + '</p>' +
    '</article>' +
    '</div>' +
    '<p class="combo-gap" id="comboGap">두 조합의 1년 고지서 차이 <strong id="comboGapAnnual">' + fmtWon(Math.abs(cc.diffAnnual)) + '원</strong>(월 <span id="comboGapMonth">' + fmtWon(Math.abs(cc.diffMonth)) + '원</span>) · 따로 산 합 <span id="comboSepSum">' + fmtWon(cc.sepSum) + '원/월</span>보다 한 고지서 합산이 <strong id="comboCliffExtra">' + signed(cc.cliffExtra) + '원/월</strong> 더 — 누진 3구간 전이 할증(연 <span id="comboCliffExtraAnnual">' + fmtWon(Math.abs(cc.cliffExtraAnnual)) + '원</span>)</p>' +
    receiptCompareSvg(combo, cc, baseKwh, month) +
    '<p class="combo-note">AI 추천 세트 = GenRank 2026-12-20 응답 질문 3개의 1위 브랜드 공시 평균(제습기 LG전자 48.70kWh N=195 · 공기청정기 위닉스 8.18kWh N=187 · 청소기 LG전자 6.91kWh N=23). KEA 효율 세트 = 한국에너지공단 공시 품목별 최저 전력 모델. KEA 3종 중 제습기 뉴페이스인터내셔널·공기청정기 헬스앤바이오 서울지점은 GenRank 응답 6개 모델에서 0회 언급된 브랜드, 청소기 일렉트로룩스코리아는 언급 6곳 중 하나. · 1년 = 월 차액 × 12</p>' +
    '</section>';
}

// ── v2.5 바로 할 일 · 모델 페이지 · 페이지별 OG 헬퍼 ─────────────────────────
function modelPageHref(cat, model) {
  return '/m/' + encodeURIComponent(cat) + '/' + encodeURIComponent(model);
}
function searchLinksFor(brand, model) {
  const q = encodeURIComponent(String(brand || '') + ' ' + String(model || ''));
  return {
    naver: 'https://search.naver.com/search.naver?query=' + q,
    daum: 'https://search.daum.net/search?w=tot&q=' + q
  };
}
function keaModelViewUrl(cat, no) {
  return 'https://eep.energy.or.kr/certification/certi_view_' + (KEA_ITEM_NO[cat] || 145) + '.aspx?no=' + encodeURIComponent(no || '');
}
function pageOgKeyForEntity(slug) {
  const map = { 'lg전자': 'e-lgjeonja', '위닉스': 'e-winix', '위닉스-제로-s': 'e-winix-zero-s', '삼성': 'e-samsung', '삼성전자-블루스카이-3100': 'e-samsung-bluesky-3100' };
  return map[slug] || null;
}
function pageOgPng(origin, key) {
  const safe = String(key || '').replace(/[^a-zA-Z0-9\-_]/g, '');
  if (safe) {
    const fp = path.join(ROOT, 'og', 'p_' + safe + '.png');
    if (fs.existsSync(fp)) return origin + '/og/p/' + safe + '.png';
  }
  return origin + '/og/_default.png';
}
let _demoModelLinksCache = null;
function demoModelLinks() {
  if (_demoModelLinksCache) return _demoModelLinksCache;
  const out = { models: [] };
  try {
    const weeks = EditionCache.listEditionWeeks();
    const ed = weeks.length ? EditionCache.loadEdition(weeks[0]) : null;
    if (ed && ed.questions) {
      for (const q of DEMO_QUESTIONS) {
        const eq = ed.questions[q.slug];
        if (!eq || !eq.current) continue;
        const rk = rankEntities(eq.current);
        if (!rk.rows.length) continue;
        const m = matchKea(rk.rows[0].name, q.kea);
        const B = m ? bModelFor(m) : null;
        const C = pickLowestModel(q.kea);
        if (B) out.models.push({ cat: q.kea, kind: 'B', model: B.model, brand: B.brand, no: B.no, kwh: B.monthly_kwh, grade: B.grade });
        if (C) out.models.push({ cat: q.kea, kind: 'C', model: C.model, brand: C.brand, no: C.no, kwh: C.monthly_kwh, grade: C.grade });
      }
    }
  } catch (e) { /* 인덱스 생성 실패 시 빈 목록 */ }
  // 중복 제거 (같은 모델·번호)
  const seen = new Set();
  out.models = out.models.filter((x) => { const k = x.cat + '/' + x.model + '/' + x.no; if (seen.has(k)) return false; seen.add(k); return true; });
  _demoModelLinksCache = out;
  return out;
}
function siteIndexHtml() {
  const ml = demoModelLinks();
  const modelLinks = ml.models.map((x) => '<a href="' + modelPageHref(x.cat, x.model) + '">' + esc(x.brand + ' ' + x.model) + ' (' + esc(x.cat === 'air_purifier' ? '공기청정기' : x.cat === 'vacuum' ? '청소기' : '제습기') + ')</a>').join(' ');
  return '<nav class="site-index" id="siteIndex" aria-label="페이지별 고유 주소 색인">' +
    '<h2>페이지별 고유 주소 <span class="meta">— 주소마다 제목·설명·공유 그림이 따로 있습니다</span></h2>' +
    '<p><strong>질문</strong> ' + DEMO_QUESTIONS.map((q) => '<a href="/q/' + q.slug + '">' + esc(q.short) + '</a>').join(' ') + '</p>' +
    '<p><strong>카테고리</strong> <a href="/c/products-home-air">공기청정기 및 냉난방 가전</a> <a href="/c/products-home-vacuums">청소기 및 로봇청소기</a></p>' +
    '<p><strong>브랜드·제품</strong> <a href="/e/' + encodeURIComponent('lg전자') + '">LG전자</a> <a href="/e/' + encodeURIComponent('위닉스-제로-s') + '">위닉스 제로 S</a></p>' +
    (modelLinks ? '<p><strong>모델</strong> ' + modelLinks + '</p>' : '') +
    '<p><strong>안내</strong> <a href="/states">상태별 안내 10가지</a> <a href="/design">디자인 명세·스크린샷</a> <a href="/sitemap.xml">sitemap.xml</a></p>' +
    '</nav>';
}

function renderQuestionHtml(model, origin, opts) {
  const { slug, kwh, added, month, baseKwh, fromBill, weekStart, questionText, top, prevPos, spec, delta, d4, top5, keaCat, match, B, C, deltaB, deltaC, cross, copy, statusInfo, categoryKey, combo, comboCalc, swap } = model;
  const name = top.name;
  const h1Text = copy.h1;
  const dA = delta.deltaBill;

  // ── v2.3 판정 밴드(#verdict) · v2.4 아날로그 전력계·스위치·주홍 도장 · 3종 세트 대조(#combo) ──
  const vt = (combo && comboCalc) ? comboVerdictText(combo, comboCalc) : null;
  const stampCrossed = !!(delta.crossedCliff && delta.cliff);
  const stampText = stampCrossed
    ? (fmtWon(delta.cliff.kwh) + 'kWh 돌파 · +' + fmtWon(dA) + '원/월')
    : (delta.cliff ? (fmtWon(delta.cliff.kwh) + '까지 ' + delta.remainingToCliff + 'kWh 남음 · +' + fmtWon(dA) + '원/월') : ('+' + fmtWon(dA) + '원/월'));
  const meterReadout = baseKwh + ' → ' + delta.after.kwh + 'kWh' + (stampCrossed ? ' · ' + fmtWon(delta.cliff.kwh) + 'kWh 돌파' : (delta.cliff ? ' · ' + fmtWon(delta.cliff.kwh) + '까지 ' + delta.remainingToCliff + 'kWh 남음' : ''));
  const powerLabel = 'AI 1위 ' + shortBrandName(copy.brand) + ' ' + copy.itemShort + ' 켜기 ▶';
  const meterRow =
    '<div class="meter-row" id="meterBox" data-powered="0" data-crossed="' + (stampCrossed ? '1' : '0') + '">' +
    analogMeterSvg(model) +
    '<div class="meter-side">' +
    '<button type="button" class="act power-btn" id="powerBtn" aria-pressed="false" data-power="off" data-c="' + fmtNum(spec.monthly_kwh, 2) + '">' + esc(powerLabel) + '</button>' +
    '<p class="meter-readout" id="meterReadout">' + esc(meterReadout) + '</p>' +
    '<p class="stamp" id="stamp" data-stamped="0"><span id="stampText">' + esc(stampText) + '</span></p>' +
    '</div></div>';
  const ddayInfo = (delta.cliff && baseKwh < delta.cliff.kwh && spec.monthly_kwh > 0) ? (() => {
    const remainNow = delta.cliff.kwh - baseKwh;
    const days = Math.max(1, Math.round(remainNow / spec.monthly_kwh * 30));
    return { days, daily: spec.monthly_kwh / 30, cliffKwh: delta.cliff.kwh, remainNow };
  })() : null;
  const ddayHtml = ddayInfo
    ? '<p class="dday-line" id="ddayLine" data-days="' + ddayInfo.days + '"><strong>D-' + ddayInfo.days + '</strong> 이 제품을 쓰면 ' + ddayInfo.days + '일 뒤 ' + fmtWon(ddayInfo.cliffKwh) + 'kWh 돌파 · 하루 ' + fmt2(ddayInfo.daily) + 'kWh</p>'
    : '';
  // v2.5.1 첫 뷰포트(844px) 라벨 반전 1줄 — 스위치 ON(또는 라벨 뒤집기) 순간 #verdict 안에서 노출(초기 display:none)
  const lfInlineHtml = '<p class="lf-inline" id="lfInline">법정 라벨 <strong id="lfInlineLabel">' + fmtWon(delta.labelMonthlyCost) + '원</strong> → 한전 고지서 <strong id="lfInlineBill">+' + fmtWon(dA) + '원/월</strong></p>';
  const verdictSection = (vt && combo && comboCalc)
    ? '<section class="verdict" id="verdict" aria-label="누진 절벽 판정 · 아날로그 전력계">' +
      '<p class="verdict-line" id="verdictLine" data-verdict="' + esc(vt.state) + '">' +
      '<strong class="verdict-tag" id="verdictTag">' + esc(vt.tag) + '</strong>' +
      '<span id="verdictText">' + esc(vt.text) + '</span></p>' +
      '<p class="verdict-sub" id="verdictSub">' + esc(vt.sub) + '</p>' +
      ddayHtml +
      meterRow +
      lfInlineHtml +
      '</section>'
    : '';
  const comboHtml = (combo && comboCalc) ? comboSectionHtml(combo, comboCalc, baseKwh, month, dA) : '';
  const annualA = dA * 12;
  const db = deltaB ? deltaB.deltaBill : null;
  const dc = deltaC ? deltaC.deltaBill : null;
  const annualB = db != null ? db * 12 : null;
  const annualC = dc != null ? dc * 12 : null;
  const saveB = db != null ? (dA - db) * 12 : null;
  const saveC = dc != null ? (dA - dc) * 12 : null;
  const deltaStr = '+' + fmtWon(dA) + '원/월';
  const drill = delta.crossedCliff && delta.cliff
    ? '[' + delta.cliff.kwh + 'kWh 누진 ' + (delta.tierAfter === 4 ? '슈퍼유저' : delta.tierAfter + '구간') + ' 돌파]'
    : (delta.cliff ? '[' + delta.cliff.kwh + 'kWh 문턱까지 ' + delta.remainingToCliff + 'kWh]' : '[최고 구간]');
  const gapSign = delta.hiddenGap >= 0 ? '+' : '−';
  const gapText = gapSign + fmtWon(Math.abs(delta.hiddenGap)) + '원';
  const gapSentence = delta.hiddenGap >= 0
    ? '라벨 표기(<span id="labelCost">' + fmtWon(delta.labelMonthlyCost) + '원</span>)보다 매달 <strong id="gapVal">' + gapText + '</strong> 더 청구됩니다.'
    : '라벨 표기(<span id="labelCost">' + fmtWon(delta.labelMonthlyCost) + '원</span>)보다 매달 <strong id="gapVal">' + gapText + '</strong> 적게 청구됩니다.';
  const rankDeltaText = prevPos == null ? '지난주 순위 없음(신규 진입)' : (prevPos > top.pos ? '지난주 대비 ▲' + (prevPos - top.pos) + '계단 (지난주 ' + prevPos + '위 → 이번 주 ' + top.pos + '위)' : prevPos === top.pos ? '지난주와 같은 ' + top.pos + '위' : '지난주 대비 ▼' + (top.pos - prevPos) + '계단 (지난주 ' + prevPos + '위 → 이번 주 ' + top.pos + '위)');

  const isRoot = !!(opts && opts.isRoot);
  const canonical = isRoot ? origin + '/' : origin + '/q/' + encodeURIComponent(slug);
  const ogImage = origin + '/og/' + encodeURIComponent(slug) + '.png?kwh=' + kwh + '&month=' + month + (added ? '&added=' + added : '');
  const title = copy.title;
  const description = copy.description;
  const ogTitle = copy.ogTitle;
  const ogImageAlt = copy.ogImageAlt;

  const breadcrumb = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: isRoot
      ? [{ '@type': 'ListItem', position: 1, name: '한 달 뒤 고지서', item: origin + '/' }]
      : [{ '@type': 'ListItem', position: 1, name: '한 달 뒤 고지서', item: origin + '/' },
         { '@type': 'ListItem', position: 2, name: questionText, item: canonical }]
  };
  const faq = {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: [
      { '@type': 'Question', name: questionText, acceptedAnswer: { '@type': 'Answer', text: h1Text } },
      { '@type': 'Question', name: '에너지효율 라벨 표기 금액과 실제 전기요금 고지서가 다른 이유는?', acceptedAnswer: { '@type': 'Answer', text: '라벨의 연간 에너지비용은 법정 환산단가 160원/kWh 기준이지만, 한전 주택용(저압) 누진 요금은 200/400kWh 문턱을 넘으면 세후 약 363원/kWh(3구간)와 기본요금 +5,700원이 함께 붙습니다.' } }
    ],
    url: canonical, isPartOf: { '@type': 'WebSite', name: '한 달 뒤 고지서', url: origin + '/' }
  };

  const bd = delta.before, ad = delta.after;
  const breakdown = '<dl class="breakdown" id="breakdown">' +
    '<dt>기본요금 (' + fmtWon(bd.baseFee) + ' → ' + fmtWon(ad.baseFee) + '원)</dt><dd>' + (ad.baseFee - bd.baseFee >= 0 ? '+' : '') + fmtWon(ad.baseFee - bd.baseFee) + '원</dd>' +
    '<dt>전력량요금 (' + fmtWon(bd.energyFee) + ' → ' + fmtWon(ad.energyFee) + '원)</dt><dd>+' + fmtWon(ad.energyFee - bd.energyFee) + '원</dd>' +
    '<dt>기후환경요금 (9원/kWh)</dt><dd>+' + fmtWon(ad.climateFee - bd.climateFee) + '원</dd>' +
    '<dt>연료비조정 (+5원/kWh · 2026 Q4)</dt><dd>+' + fmtWon(ad.fuelFee - bd.fuelFee) + '원</dd>' +
    '<dt>전기요금계</dt><dd>' + fmtWon(bd.subtotal) + ' → ' + fmtWon(ad.subtotal) + '원</dd>' +
    '<dt>부가가치세 (10%)</dt><dd>+' + fmtWon(ad.vat - bd.vat) + '원</dd>' +
    '<dt>전력산업기반기금 (2.7%)</dt><dd>+' + fmtWon(ad.fund - bd.fund) + '원</dd>' +
    '<dt class="sum">최종 청구액 (' + bd.kwh + ' → ' + ad.kwh + 'kWh)</dt><dd class="sum">' + fmtWon(bd.total) + ' → ' + fmtWon(ad.total) + '원</dd>' +
    '</dl>';

  // ── v2.2 #revisitBar (영수증 바로 아래 · <details> 밖) — 합산 담기·하계 예고·교차 티저 ──
  const addTarget = round1(added + spec.monthly_kwh);
  const afterAddKwh = Kepco.calcKepcoBill(baseKwh + spec.monthly_kwh, month).kwh;
  const s7 = Kepco.deltaForProduct(baseKwh, spec.monthly_kwh, 7);
  const s12 = Kepco.deltaForProduct(baseKwh, spec.monthly_kwh, 12);
  const summerDiff = s7.deltaBill - s12.deltaBill;
  const summerDiffStr = summerDiff === 0 ? '0원' : ((summerDiff < 0 ? '-' : '+') + fmtWon(Math.abs(summerDiff)) + '원');
  const summerSameKwh = Kepco.calcKepcoBill(baseKwh + spec.monthly_kwh, 7).kwh;
  const rbAddHref = '/q/' + encodeURIComponent(slug) + '?kwh=' + kwh + '&month=' + month + '&added=' + addTarget;
  const rbSummerHref = '/q/' + encodeURIComponent(slug) + '?kwh=' + kwh + '&month=7&added=' + addTarget;
  const rbClearHref = '/q/' + encodeURIComponent(slug) + '?kwh=' + kwh + '&month=' + month;
  const cvT = cross.coverage, grT = cross.grade;
  const crossGradeTeaser = grT.grade1Count
    ? '1등급 안에서도 전력 ' + Math.round(grT.grade1Ratio) + '배 차이'
    : '모델 전력 ' + fmtNum(grT.modelRatio, 2) + '배 차이';
  const crossTeaser = '주간 순위 급변·등급별 전력 분포·언급 편중의 근거';
  const swSigned = (v) => (v > 0 ? '+' : (v < 0 ? '−' : '')) + fmtWon(Math.abs(v));
  const swapLineText = swap
    ? ('주간 1위 교체 델타 · 직전 판 ' + esc(statusInfo.prevEdition || '') + ' 1위 ' + esc(swap.prevName) + '(' + swSigned(swap.prevDelta) + '원/월) → 이번 주 ' + esc(swap.curName) + '(' + swSigned(swap.curDelta) + '원/월) · 고지서 ' + (swap.diff === 0 ? '변동 0원' + (swap.prevName !== swap.curName ? ' (같은 공시 전력)' : ' (1위 유지)') : (swSigned(swap.diff) + '원/월')))
    : '주간 1위 교체 델타 · 직전 판 데이터 없음';
  const revisitBar =
    '<div class="revisit-bar" id="revisitBar" aria-label="재방문 이유">' +
    '<p class="rb-line" id="rbAdd">' +
    '<a id="addLink" data-add-link href="' + esc(rbAddHref) + '">우리 집 가전 합산에 담기 (<span id="addDetail">+' + fmt2(spec.monthly_kwh) + 'kWh → ' + afterAddKwh + 'kWh</span>)</a> · ' +
    (added
      ? '<span id="savedState" data-saved="' + added + '">저장됨 +' + added + 'kWh</span> · <a id="clearLink" data-clear-link href="' + esc(rbClearHref) + '">누적 비우기</a>'
      : '<span id="savedState" data-saved="0">이 기기에 저장</span>') +
    '<span id="resumeSlot"></span> · ' +
    '<a id="summerLink" data-summer-link href="' + esc(rbSummerHref) + '"><span id="summerLead">7~8월엔 같은 ' + summerSameKwh + 'kWh도</span> <span id="summerText">+' + fmtWon(s7.deltaBill) + '원/월</span> (<span id="summerCmp">12월 +' + fmtWon(s12.deltaBill) + '원 대비 ' + summerDiffStr + '</span>)</a>' +
    '</p>' +
    '<p class="rb-line" id="swapLine" data-swap-diff="' + (swap ? swap.diff : '') + '">' + swapLineText + '</p>' +
    '<p class="rb-line rb-visit" id="visitLine" data-visit="none"></p>' +
    '<p class="rb-line rb-visit" id="candLine" data-cand=""></p>' +
    '<p class="rb-line" id="rbCross">' + esc(crossTeaser) + ' → <a href="#crossCards">교차 발견 3가지</a></p>' +
    '</div>';

  const brandAliasGroups = (() => {
    if (!keaCat) return [];
    const g = {};
    for (const t of top5) {
      const mm = matchKea(t.name, keaCat);
      if (!mm || mm.method !== 'brand') continue;
      (g[mm.brand] = g[mm.brand] || []).push({ name: t.name, kwh: mm.monthly_kwh, n: mm.avg && mm.avg.sample_count });
    }
    return Object.keys(g).filter((k) => g[k].length > 1).map((k) => ({ brand: k, names: g[k].map((x) => x.name), kwh: g[k][0].kwh, n: g[k][0].n }));
  })();
  const aliasNote = brandAliasGroups.map((ag) => '<p class="acc-note" data-alias-note="' + esc(ag.brand) + '">1~5위 동일 브랜드 별칭: ' + esc(ag.names.join(' · ')) + ' (' + ag.names.length + '개)는 같은 회사(' + esc(ag.brand) + ')의 다른 엔티티 이름이라, KEA 공시 ' + ag.n + '개 모델 평균(' + fmt2(ag.kwh) + 'kWh)에 같은 값으로 매칭됩니다.</p>').join('');
  const topList = '<ol class="top-list" aria-label="GenRank 추천 1~5위와 월 추가 청구액">' + top5.map((t) => {
    const dd = t.delta != null ? '+' + fmtWon(t.delta) + '원/월' : '계산 불가';
    const sp = t.spec ? ' · ' + fmtNum(t.spec.monthly_kwh, 2) + 'kWh/월 · ' + esc(t.match.badge) : ' · KEA 미매칭';
    const ag = brandAliasGroups.find((g) => g.names.includes(t.name));
    const aliasBadge = (ag && ag.names[0] !== t.name) ? ' <span class="tl-alias" data-alias-of="' + esc(ag.brand) + '">[' + esc(ag.brand) + ' 동일 KEA 매칭]</span>' : '';
    return '<li data-top-pos="' + t.pos + '" data-c="' + (t.spec ? t.spec.monthly_kwh : '') + '"><span class="tl-pos">' + t.pos + '위</span><span class="tl-name">' + entityGenrankLink(t.slug, t.name) + aliasBadge + '</span>' +
      '<span class="tl-meta">1순위 ' + t.rank1 + '/' + model.ranking.totalModels + '모델 · 언급 ' + t.models + '/' + model.ranking.totalModels + ' · 평균 ' + (t.avgRank == null ? '-' : t.avgRank) + '위' + sp + ' → ' + dd + '</span></li>';
  }).join('') + '</ol>';

  const altLabel = B ? (B.grade === 1 ? '1등급 대안 모델명 복사' : '자사 최저 전력 모델명 복사') : '대안 모델명 복사';
  const altRow = B
    ? '<p class="alt-row" data-alt-row><strong>' + (B.grade === 1 ? '1등급 대안 모델명' : '자사 최저 전력 모델명') + ':</strong> <span id="altModel" data-alt-model="' + esc(B.model) + '">' + esc(B.model) + '</span>' +
      ' · 공시 ' + fmtNum(B.monthly_kwh, 2) + 'kWh/월 · 라벨 ' + fmtWon(Math.round(B.monthly_kwh * 160 / 10) * 10) + '원/월 · ' + (B.grade != null ? B.grade + '등급' : '등급 없음') + ' · ' + esc(B.completed_at || '완료일 없음') +
      ' · ' + esc(B.kindKo) + ' · <a href="https://eep.energy.or.kr/certification/certi_view_' + KEA_ITEM_NO[B.cat] + '.aspx?no=' + encodeURIComponent(B.no || '') + '" target="_blank" rel="noopener noreferrer">KEA 공시 원문 ↗</a></p>'
    : '<p class="alt-row" data-alt-row>대안 모델을 찾지 못했습니다.</p>';

  const keaSource = match
    ? (match.method === 'brand'
      ? '한국에너지공단 ' + KEA_CAT_KO[keaCat] + ' 공시 ' + match.brand + ' ' + match.avg.sample_count + '개 모델 평균 · <a href="' + KEA.meta.categories[keaCat].list_url + '" target="_blank" rel="noopener noreferrer">KEA ' + KEA_CAT_KO[keaCat] + ' 목록 ↗</a>'
      : '한국에너지공단 ' + KEA_CAT_KO[keaCat] + ' 공시 모델 ' + esc(match.model.model) + (match.model.grade != null ? ' (' + match.model.grade + '등급)' : '') + ' · ' + esc(match.model.completed_at || '') + ' 완료 · <a href="https://eep.energy.or.kr/certification/certi_view_' + KEA_ITEM_NO[keaCat] + '.aspx?no=' + encodeURIComponent(match.model.no || '') + '" target="_blank" rel="noopener noreferrer">KEA 공시 원문 ↗</a>')
    : '';

  // ── A/B/C 1년 고지서 맞대결 ────────────────────────────────────────────────
  const brandSlug = brandSlugFor(copy.brand, model.ranking);
  const brandLink = brandSlug ? entityGenrankLink(brandSlug, copy.brand) : esc(copy.brand);
  const aLatest = match && match.method === 'brand' ? (match.avg.latest_completed_at || '') : (match && match.model ? (match.model.completed_at || '') : '');
  const aGrade = match ? (match.method === 'brand' ? ('평균 ' + (match.avg.grade_avg != null ? match.avg.grade_avg : '-') + '등급') : (match.model.grade != null ? match.model.grade + '등급' : '등급 없음')) : '-';
  const aN = spec.sampleCount;

  const savingText = (v) => v == null ? '' : (v > 0 ? '연 ' + fmtWon(v) + '원 절감' : (v === 0 ? '브랜드 내 전 모델 동일 구간(연간 차이 0원)' : '연 ' + fmtWon(-v) + '원 더 나옴'));

  // ── v2.5: 바로 할 일(대안 구매·비교 CTA) · 에너지효율 라벨 뒤집기 · D-day ──────
  const primaryAlt = (B && saveB != null && saveB > 0)
    ? { kind: 'B', model: B.model, brand: B.brand, kwh: B.monthly_kwh, grade: B.grade, no: B.no, cat: B.cat, save: saveB }
    : (C ? { kind: 'C', model: C.model, brand: C.brand, kwh: C.monthly_kwh, grade: C.grade, no: C.no, cat: C.cat, save: saveC || 0 } : null);
  const secondaryAlt = (primaryAlt && primaryAlt.kind === 'B' && C && saveC != null && saveC > primaryAlt.save)
    ? { kind: 'C', model: C.model, brand: C.brand, kwh: C.monthly_kwh, grade: C.grade, no: C.no, cat: C.cat, save: saveC }
    : null;
  const naSearch = primaryAlt ? searchLinksFor(primaryAlt.brand, primaryAlt.model) : null;
  const naKeaHref = primaryAlt ? keaModelViewUrl(primaryAlt.cat, primaryAlt.no) : '';
  const naCopyLabel = primaryAlt
    ? (primaryAlt.kind === 'B' ? (B.grade === 1 ? '1등급 대안 모델명 복사' : '자사 최저 전력 모델명 복사') : '품목 최저 모델명 복사')
    : '대안 모델명 복사';
  const flipBaseDelta = delta.after.baseFee - delta.before.baseFee;
  const flipBackSub = (delta.crossedCliff && delta.cliff ? fmtWon(delta.cliff.kwh) + 'kWh 문턱 돌파(+1단계) · ' : (delta.cliff ? fmtWon(delta.cliff.kwh) + 'kWh까지 ' + delta.remainingToCliff + 'kWh · ' : '')) + tierAfterLabel(delta.tierAfter) + (flipBaseDelta ? ' · 기본요금 ' + (flipBaseDelta > 0 ? '+' : '−') + fmtWon(Math.abs(flipBaseDelta)) + '원' : '');
  const lfGapText = '라벨보다 월 ' + (delta.hiddenGap >= 0 ? '+' : '−') + fmtWon(Math.abs(delta.hiddenGap)) + '원';
  const labelFlipHtml =
    '<div class="label-flip" id="labelFlip" data-flipped="0" aria-label="에너지효율 라벨 뒤집기">' +
    '<div class="lf-face lf-front">' +
    '<p class="lf-kicker">에너지효율 라벨 (법정 환산 160원/kWh)</p>' +
    '<p class="lf-big" id="lfLabel">월 ' + fmtWon(delta.labelMonthlyCost) + '원</p>' +
    '<p class="lf-sub" id="lfFrontSub">공시 ' + fmt2(spec.monthly_kwh) + 'kWh/월 · ' + esc(formatGrade(spec)) + '</p>' +
    '</div>' +
    '<div class="lf-face lf-back">' +
    '<p class="lf-kicker">같은 제품, 한전 고지서엔</p>' +
    '<p class="lf-big" id="lfBill">+' + fmtWon(dA) + '원/월</p>' +
    '<p class="lf-sub" id="lfBackSub">' + esc(flipBackSub) + '</p>' +
    '<p class="lf-gap" id="lfGap">' + esc(lfGapText) + '</p>' +
    '</div>' +
    '<button type="button" class="act lf-btn" id="labelFlipBtn" aria-pressed="false">라벨 뒤집어 실제 고지서 보기 ▸</button>' +
    '</div>';
  const nextActionsHtml =
    '<section class="next-actions" id="nextActions" aria-label="결과를 본 뒤 바로 할 일">' +
    '<h2>결과를 본 뒤 바로 할 일</h2>' +
    (primaryAlt ? '<div class="na-row" data-na="swap">' +
      '<p class="na-title"><span class="na-num">1</span> 더 가벼운 대안으로 바꾸기 — <a class="na-model-link" href="' + modelPageHref(primaryAlt.cat, primaryAlt.model) + '"><strong id="naModel">' + esc(primaryAlt.brand) + ' ' + esc(primaryAlt.model) + '</strong></a> <span class="na-spec">공시 ' + fmt2(primaryAlt.kwh) + 'kWh · ' + (primaryAlt.grade != null ? primaryAlt.grade + '등급' : '등급 없음') + '</span> <strong class="na-save" id="naSave" data-na-kind="' + primaryAlt.kind + '">연 ' + fmtWon(primaryAlt.save) + '원 절감</strong></p>' +
      '<div class="actions na-links">' +
      '<a class="act na-primary" id="naNaver" href="' + esc(naSearch.naver) + '" target="_blank" rel="noopener noreferrer">네이버에서 최저가 비교 ↗</a>' +
      '<button type="button" class="act na-primary" id="candBtn" data-cand-btn aria-pressed="false">살 후보에 담기</button>' +
      '<a class="act ghost" id="naDaum" href="' + esc(naSearch.daum) + '" target="_blank" rel="noopener noreferrer">다음에서 최저가 비교 ↗</a>' +
      '<a class="act ghost" id="naKea" href="' + esc(naKeaHref) + '" target="_blank" rel="noopener noreferrer">KEA 공시 원문 ↗</a>' +
      '</div>' +
      '<p class="na-minor"><button type="button" class="linkbtn" id="copyAltBtn" data-copy-alt data-alt-model="' + esc(primaryAlt.model) + '">' + esc(naCopyLabel) + '</button> · <a id="naModelPage" href="' + modelPageHref(primaryAlt.cat, primaryAlt.model) + '">이 모델 제원표 →</a></p>' +
      (secondaryAlt ? '<p class="na-secondary">품목 전체 최저 <a href="' + modelPageHref(secondaryAlt.cat, secondaryAlt.model) + '">' + esc(secondaryAlt.brand) + ' ' + esc(secondaryAlt.model) + '</a>(' + fmt2(secondaryAlt.kwh) + 'kWh, ' + (secondaryAlt.grade != null ? secondaryAlt.grade + '등급' : '등급 없음') + ')는 연 ' + fmtWon(secondaryAlt.save) + '원 절감 · <a href="' + esc(searchLinksFor(secondaryAlt.brand, secondaryAlt.model).naver) + '" target="_blank" rel="noopener noreferrer">네이버 비교 ↗</a> · <span class="na-avail">공시 모델명 기준 — 실제 판매명·재고는 최저가 검색에서 확인</span></p>' : '') +
      '</div>' : '') +
    '<div class="na-row" data-na="benefit">' +
      '<p class="na-title"><span class="na-num">2</span> ' + fmtWon(delta.cliff ? delta.cliff.kwh : 400) + 'kWh 넘기 전에 한전에서 사용량 확인·신청</p>' +
      '<div class="actions na-links">' +
      '<a class="act ghost" id="naPower" href="https://pp.kepco.co.kr/" target="_blank" rel="noopener noreferrer">한전 파워플래너 사용량 보기 ↗</a>' +
      '<a class="act ghost" id="naCashback" href="https://en-ter.co.kr/ec/main/main.do" target="_blank" rel="noopener noreferrer">주택용 에너지캐시백 신청 ↗</a>' +
      '</div>' +
      '<p class="na-minor"><a class="linkbtn" id="icsBtn" href="/recheck.ics?slug=' + encodeURIComponent(slug) + '&amp;kwh=' + kwh + '&amp;month=' + month + '">매월 1일 누진 구간 알림(.ics)</a></p>' +
      '<p class="na-note">한전 파워플래너는 실시간 사용량·예상요금, 에너지캐시백은 전기 사용량을 줄이면 요금을 돌려주는 제도입니다(신청·자격은 한전 안내 확인).</p>' +
    '</div>' +
    '<div class="na-row" data-na="share">' +
      '<p class="na-title"><span class="na-num">3</span> 가족에게 고지서 보내기</p>' +
      '<div class="actions na-links">' +
      '<button type="button" class="act na-primary" id="sharePngBtn" data-share-png><span aria-hidden="true">■ </span>가족에게 보낼 종이 고지서 저장 (PNG)</button>' +
      '<button type="button" class="act ghost" id="nativeShareBtn" data-native-share>폰으로 바로 공유 (카톡·문자)</button>' +
      '<button type="button" class="act ghost" id="copyLinkBtn" data-copy-link>고지서 링크 공유</button>' +
      '</div>' +
      '<p class="na-minor"><button type="button" class="linkbtn" id="copyShareBtn" data-copy-share>다음 달 고지서 공유 문장 복사</button> · <a href="https://www.genrank.com/ko-kr/q/' + encodeURIComponent(slug) + '" target="_blank" rel="noopener noreferrer" data-genrank-link>GenRank 원문 확인 ↗</a></p>' +
    '</div>' +
    '<p class="toast" id="toast" role="status" aria-live="polite"></p>' +
    '</section>';

  let bLabel = 'B. 같은 브랜드 최근 24개월 1등급 최저';
  let bNote = '';
  if (B) {
    if (B.kind === 'brand_lowest') bLabel = 'B. 같은 브랜드 최저 전력 모델 (1등급 모델 없음)';
    else if (B.kind === 'brand_lowest_replaced') bLabel = 'B. 같은 브랜드 최저 전력 모델 (최근 1등급 최저 ' + fmt2(B.recentGrade1.monthly_kwh) + 'kWh > 평균 ' + fmt2(copy.h1Data.aKwh) + 'kWh)';
    if (B.recentGrade1) {
      bNote = '최근 24개월 1등급 최저 ' + B.recentGrade1.model + '(' + fmt2(B.recentGrade1.monthly_kwh) + 'kWh, ' + B.recentGrade1.completed_at + ' 공시)는 자사 평균 ' + fmt2(copy.h1Data.aKwh) + 'kWh보다 전력 ' + pct1(copy.pctMore) + '% 더 써서 같은 브랜드 최저 전력 모델로 대체했습니다.';
    }
    if (keaCat === 'vacuum') {
      bNote = 'LG전자 1등급 모델 0개 → 브랜드 최저 전력 모델 ' + B.model + '(' + fmt2(B.monthly_kwh) + 'kWh, ' + (B.grade != null ? B.grade + '등급' : '등급 없음') + ')' + (B.completed_at ? ', ' + B.completed_at + ' 공시' : '') + ' — 평균 ' + fmt2(copy.h1Data.aKwh) + 'kWh와 같은 누진 구간이라 절감 0원.';
    }
    if (keaCat === 'dehumidifier') {
      bNote = '브랜드 전체 최저 DQ100PBS 25.70kWh(2015-04-20 공시, 1등급) → 연 159,480원 절감.';
    }
  }
  let cNote = '';
  if (keaCat === 'vacuum' && copy.rec) {
    cNote = '2016년 공시(4등급) · 최근 24개월 최저 ' + copy.rec.brand + ' ' + copy.rec.model + ' ' + fmt2(copy.rec.monthly_kwh) + 'kWh(' + copy.rec.completed_at + ' 공시, ' + copy.rec.grade + '등급) → +' + fmtWon(copy.recDelta) + '원/월.';
  }
  if (keaCat === 'dehumidifier') {
    cNote = '미언급 최저 18.75kWh는 뉴페이스인터내셔널 SCF-1A-12L(1등급, 2025-05-27) 외 대우컴프레셔 SLCB-A03AWCA(2등급, 2026-10-01 공시, 14개 모델 평균 18.75kWh) 등.';
  }
  if (keaCat === 'air_purifier') {
    cNote = '품목 전체 최저 전력 모델 · 1등급 중간값 ' + fmt2(cross.grade.grade1Median) + 'kWh의 7% 수준.';
  }

  const compare =
    '<section class="compare" id="compare" aria-label="A/B/C 1년 고지서 맞대결">' +
    '<h2>AI 1위 평균 그대로 vs 같은 브랜드 1등급 최저 vs 품목 최저 — 1년 고지서</h2>' +
    '<div class="compare-grid">' +
    '<article class="compare-col compare-a" data-compare="A">' +
    '<p class="compare-label">A. AI 1위 브랜드 공시 평균</p>' +
    '<p class="compare-model">' + brandLink + ' · AI 추천 1위</p>' +
    '<p class="compare-spec">공시 월 ' + fmt2(copy.h1Data.aKwh) + 'kWh · ' + esc(aGrade) + ' · ' + esc(aLatest) + ' 최신 · 표본 N=' + aN + ' 모델 · n=1 브랜드</p>' +
    '<p class="compare-won"><strong id="compareAMonth">+' + fmtWon(dA) + '원/월</strong></p>' +
    '<p class="compare-year">연 <span id="compareAAnnual">' + fmtWon(annualA) + '원</span></p>' +
    '</article>' +
    '<article class="compare-col compare-b" data-compare="B">' +
    '<p class="compare-label">' + esc(bLabel) + '</p>' +
      (B ? '<p class="compare-model"><a href="' + modelPageHref(B.cat, B.model) + '">' + esc(B.model) + '</a> · ' + (B.grade != null ? B.grade + '등급' : '등급 없음') + ' · ' + esc(B.completed_at || '완료일 없음') + ' 공시</p>' +
      '<p class="compare-spec">공시 월 ' + fmt2(B.monthly_kwh) + 'kWh · 표본 N=1 모델 · n=1 브랜드 · ' + esc(B.brand) + '</p>' +
      '<p class="compare-won"><strong id="compareBMonth">+' + fmtWon(db) + '원/월</strong></p>' +
      '<p class="compare-year">연 <span id="compareBAnnual">' + fmtWon(annualB) + '원</span> · <span id="compareBSave">' + esc(savingText(saveB)) + '</span></p>' +
      (bNote ? '<p class="compare-note">' + esc(bNote) + '</p>' : '')
      : '<p class="compare-note">대안 모델 없음</p>') +
    '</article>' +
    '<article class="compare-col compare-c" data-compare="C">' +
    '<p class="compare-label">C. 품목 전체 최저 전력 모델</p>' +
    (C ? '<p class="compare-model"><a href="' + modelPageHref(C.cat, C.model) + '">' + esc(C.brand) + ' ' + esc(C.model) + '</a> · ' + (C.grade != null ? C.grade + '등급' : '등급 없음') + ' · ' + esc(C.completed_at || '완료일 없음') + ' 공시</p>' +
      '<p class="compare-spec">공시 월 ' + fmt2(C.monthly_kwh) + 'kWh · 표본 N=1 모델 · n=1 브랜드</p>' +
      '<p class="compare-won"><strong id="compareCMonth">+' + fmtWon(dc) + '원/월</strong></p>' +
      '<p class="compare-year">연 <span id="compareCAnnual">' + fmtWon(annualC) + '원</span> · <span id="compareCSave">' + esc(savingText(saveC)) + '</span></p>' +
      (cNote ? '<p class="compare-note">' + esc(cNote) + '</p>' : '')
      : '<p class="compare-note">최저 모델 없음</p>') +
    '</article>' +
    '</div>' +
    '<p class="compare-note">청구액은 우리 집 ' + baseKwh + 'kWh · ' + month + '월 · 한전 주택용(저압) 2026년 4분기 기준 · 1년 = 월 차액 × 12. A는 브랜드 공시 모델 평균(표본 N), B·C는 개별 모델 1개(표본 N=1)입니다.</p>' +
    '</section>';

  // ── 교차 발견 카드 3종 ─────────────────────────────────────────────────────
  const cv = cross.coverage, gr = cross.grade;
  const movers = cross.movers;
  const categoryLink = categoryKey
    ? '<a class="genrank-link" href="https://www.genrank.com/ko-kr/c/' + encodeURIComponent(categoryKey) + '" target="_blank" rel="noopener noreferrer" data-genrank-link>GenRank /ko-kr/c/' + esc(categoryKey) + ' ↗</a>'
    : '';
  const gradeEntityLink = brandSlug ? entityGenrankLink(brandSlug, copy.brand + ' 엔티티') : '';
  const moverItems = movers.map((mv) => {
    const dir = mv.delta > 0 ? '<span class="mover-up">▲' + mv.delta + '</span>' : '<span class="mover-down">▼' + Math.abs(mv.delta) + '</span>';
    const bill = mv.kea ? '공시 ' + fmt2(mv.kea.monthly_kwh) + 'kWh → +' + fmtWon(mv.kea.delta) + '원/월' : 'KEA 미매칭';
    return '<li data-mover="' + esc(mv.name) + '"><strong>' + esc(mv.name) + '</strong> ' + dir + ' (' + mv.prevPos + '위→' + mv.pos + '위) · ' + bill + ' · ' + entityGenrankLink(mv.slug, 'GenRank 엔티티') + '</li>';
  }).join('');
  const firstMoverLink = movers.length ? entityGenrankLink(movers[0].slug, '이번 주 1위 변동 ' + movers[0].name + ' 엔티티') : '';
  // v2.4 인기 급상승의 역설 — 이번 주 가장 크게 오른 KEA 매칭 종목의 청구액 vs AI 1위 청구액
  const reversalUp = movers.filter((mv) => mv.kea && mv.delta > 0).slice().sort((a, b) => b.delta - a.delta || (b.kea.delta - a.kea.delta))[0];
  const reversal = reversalUp ? (() => {
    const diffRv = reversalUp.kea.delta - dA;
    const word = diffRv > 0 ? '더 비쌉니다' : (diffRv < 0 ? '더 적게 냅니다' : '같습니다');
    return '<p class="reversal" id="reversal" data-reversal-diff="' + diffRv + '"><strong>인기 급상승의 역설</strong> — 이번 주 ▲' + reversalUp.delta + ' 오른 ' + esc(reversalUp.name) + '(' + fmt2(reversalUp.kea.monthly_kwh) + 'kWh)은 +' + fmtWon(reversalUp.kea.delta) + '원/월, AI 1위 ' + esc(name) + '(+' + fmtWon(dA) + '원/월)보다 ' + fmtWon(Math.abs(diffRv)) + '원 ' + word + '.</p>';
  })() : '';
  const crossCards =
    '<section class="cross-cards" id="crossCards" aria-label="GenRank 응답 × KEA 공시 교차 발견 3카드">' +
    '<h2>GenRank 응답 × 한국에너지공단 공시 — 교차 발견 3가지</h2>' +
    '<article class="cross-card" data-cross-fact="coverage">' +
    '<h3>① AI가 언급한 ' + KEA_CAT_KO[keaCat] + ' 브랜드는 ' + cv.totalBrands + '곳 중 ' + cv.mentionedBrands + '곳(' + fmtPctTrim(cv.mentionPct) + '%)</h3>' +
    '<p class="cross-body">' + crossCoverageText(model) + '</p>' +
    '<p class="cross-meta">N=' + fmtWon(gr.modelCount) + ' 모델 · ' + cv.totalBrands + ' 브랜드 · n=' + model.ranking.totalModels + '개 모델 응답 · 기준일 ' + esc(weekStart) + ' · 산식: 언급 브랜드수 ÷ KEA 공시 브랜드수 · ' + categoryLink + '</p>' +
    '</article>' +
    '<article class="cross-card" data-cross-fact="grade">' +
    '<h3>② 1등급 배지의 배신 — ' + (gr.grade1Count ? ('1등급 내 ' + Math.round(gr.grade1Ratio) + '배' + (keaCat === 'air_purifier' ? ' · 위닉스 1등급 최저 9.38kWh > 자사 평균 8.18kWh' : '') + (keaCat === 'dehumidifier' ? ' · 5등급 ' + pct1(gr.grade5BelowShare) + '%가 1등급 중간값보다 저전력' : '')) : ('공시 ' + gr.modelCount + '개 모델 중 1등급 0개 · 모델 ' + fmtNum(gr.modelRatio, 2) + '배')) + '</h3>' +
    '<p class="cross-body">' + crossGradeText(model) + (keaCat === 'dehumidifier' ? ' 4등급 ' + gr.grade4Count + '개 중 ' + gr.grade4Below + '개(' + pct1(gr.grade4BelowShare) + '%)도 1등급 중간값보다 전력을 덜 씁니다.' : '') + '</p>' +
    '<p class="cross-meta">N=' + fmtWon(gr.modelCount) + ' 모델 · KEA ' + esc(KEA.meta.collected_at) + ' 수집 공시 · 산식: 등급별 월간 소비전력 분포(모델 수 가중)' + (gr.grade1Count ? (' · 1등급 중간값 ' + fmt2(gr.grade1Median) + 'kWh') : '') + ' · ' + (gradeEntityLink || categoryLink) + '</p>' +
    '</article>' +
    '<article class="cross-card" data-cross-fact="movers">' +
    '<h3>③ 이번 주 순위 급변 (전주 ' + esc(statusInfo.prevEdition || '') + ' → ' + esc(weekStart) + ') × 고지서</h3>' +
    (moverItems ? '<ul class="mover-list">' + moverItems + '</ul>' : '<p class="cross-body">이번 주 상위 15위 안에서 전주 대비 순위가 바뀐 엔티티가 없습니다.</p>') +
    reversal +
    '<p class="cross-meta">n=' + model.ranking.totalModels + '개 모델 응답 · 현재 상위 15위 ∩ 전주 순위 · 순위 변동 = 전주 순위 − 이번 주 순위 · |변동| 내림차순 3개 · 기준일 ' + esc(weekStart) + ' · ' + firstMoverLink + '</p>' +
    '</article>' +
    '</section>';

  // ── 새로운 사실 3줄 (coverage / grade / live) ────────────────────────────
  const lu = cv.lowestUnmentionedBrand;
  const factCoverage = '공시 ' + cv.totalBrands + '개 ' + KEA_CAT_KO[keaCat] + ' 브랜드 중 GenRank ' + esc(weekStart) + ' 응답 ' + model.ranking.totalModels + '개 모델 답변이 언급한 브랜드는 ' + cv.mentionedBrands + '곳(' + fmtPctTrim(cv.mentionPct) + '%). 모델 3개 이상인 ' + cv.unmentionedN3 + '곳은 0회 언급이고 그중 최저 평균 전력은 ' + (lu ? esc(lu.brand) + ' ' + fmtKwhShort(lu.monthly_kwh) + 'kWh' : '-') + '입니다. (산식: 언급브랜드수 ÷ KEA 공시브랜드수)';
  let factGrade;
  if (gr.grade1Count === 0) {
    factGrade = '전기진공청소기 ' + gr.modelCount + '개 모델 중 1등급은 0개입니다. 5등급이 ' + gr.grade5Count + '개(' + pct1(gr.grade5Share) + '%)이고, 브랜드 평균 ' + (gr.brandAvgMin ? gr.brandAvgMin.brand + ' ' + fmtKwh(gr.brandAvgMin.monthly_kwh) : '-') + '~' + (gr.brandAvgMax ? gr.brandAvgMax.brand + ' ' + fmtKwh(gr.brandAvgMax.monthly_kwh) : '-') + 'kWh로 ' + fmtNum(gr.brandAvgRatio, 2) + '배, 모델은 ' + fmtKwh(gr.lowestModel.monthly_kwh) + '~9.38kWh로 ' + fmtNum(gr.modelRatio, 2) + '배 차이입니다.';
  } else {
    factGrade = KEA_CAT_KO[keaCat] + ' 1등급 ' + gr.grade1Count + '개 모델의 월 전력량은 ' + fmtKwh(gr.grade1Min) + '~' + fmtKwh(gr.grade1Max) + 'kWh로 ' + Math.round(gr.grade1Ratio) + '배 차이입니다. 5등급 ' + gr.grade5Count + '개 중 ' + gr.grade5Below + '개(' + pct1(gr.grade5BelowShare) + '%)가 1등급 중간값 ' + fmt2(gr.grade1Median) + 'kWh보다 전력을 덜 씁니다.';
    if (keaCat === 'air_purifier') factGrade += ' GenRank 1위 ' + copy.brand + '의 최근 1등급 최저 모델 ' + copy.g1Model + '(' + fmt2(copy.g1Kwh) + 'kWh)는 자사 평균 ' + fmt2(copy.h1Data.aKwh) + 'kWh보다 전력을 ' + pct1(copy.pctMore) + '% 더 씁니다.';
  }
  const crossedText = delta.crossedCliff && delta.cliff ? ' (' + delta.cliff.kwh + 'kWh 문턱 돌파)' : '';
  const factLive = 'GenRank 실시간 응답(측정주 ' + esc(weekStart) + ', ' + model.ranking.totalModels + '개 모델)에서 1위 ' + esc(name) + eunNeun(name) + ' 1순위 ' + top.rank1 + '/' + model.ranking.totalModels + '·언급 ' + top.models + '/' + model.ranking.totalModels + '·평균 ' + (top.avgRank == null ? '-' : top.avgRank) + '위, 공시 ' + fmtNum(spec.monthly_kwh, 2) + 'kWh를 ' + baseKwh + 'kWh에 더하면 ' + delta.before.kwh + '→' + delta.after.kwh + 'kWh로 월 +' + fmtWon(delta.deltaBill) + '원' + crossedText + '.' + (d4 ? ' cells_4w(' + esc(d4.from) + '~' + esc(d4.to) + ') 4주 언급 ' + d4.mentions + '/' + d4.trials + '회.' : '') + '';
  const facts =
    '<section class="block facts" id="facts" aria-label="새로운 사실 3줄">' +
    '<h2>이 숫자가 나온 근거</h2>' +
    '<p data-fact="coverage"><span class="fact-idx">1</span>' + factCoverage + '</p>' +
    '<p data-fact="grade"><span class="fact-idx">2</span>' + factGrade + '</p>' +
    '<p data-fact="live"><span class="fact-idx">3</span>' + factLive + '</p>' +
    '</section>';

  const defense =
    '<section class="block defense" id="defense" aria-label="서비스 안내">' +
    '<h2>이 서비스가 하는 일</h2>' +
    '<p data-defense="api">표시된 비교 대상, 추천 순위(1~' + model.ranking.rows.length + '위), 주간 순위 변동(cells_4w)은 GenRank API(/questions/{slug}/results) 응답을 주간 판(edition)으로 저장하고(data/genrank-editions/' + esc(statusInfo.cacheEdition || '') + '.json), /runs?language=ko&amp;weeks=1 로 새 주 판이 완료된 것을 확인하면 자동으로 다시 받아 갱신합니다. 같은 주 안에서는 숫자가 바뀌지 않습니다(GenRank 문서 기준). 질문 변경 시 대상 기기와 청구 순위가 전면 재계산됩니다. 요금 계산 대상 1위 기기 선정, 6개 AI 모델 추천 편중률(' + pct1(cross.coverage.mentionPct) + '%), 주간 순위 급변 고지서, A/B/C 맞대결의 기준 모델(A열) 전체가 GenRank API 응답(responses[].entities[] · cells_4w) 없이는 산출되지 않습니다.</p>' +
    '<p data-defense="nonoverlap">이 서비스는 금융·카드·쇼핑 할인이 아닌 한국전력 주택용(저압) 누진 구간 경계(200/400kWh, 하계 300/450kWh)와 한국에너지공단 효율관리제도 공시 전력량(kWh)만을 결합해 가전 구매 전 월간 전기요금 변동폭을 산출합니다. 이 서비스의 수치는 요금표 계산이 아닌 GenRank 응답 엔티티(responses[].entities[]) × 한국에너지공단 공시의 교차 통계(언급 커버리지·등급 격차·주간 순위 변동)입니다.</p>' +
    '<p data-defense="novelty">에너지효율 라벨의 표시 금액은 법정 환산단가(160원/kWh) 기준이지만, 실제 고지서는 기존 사용량에 얹혀 400kWh 문턱을 넘는 순간 세후 약 363원/kWh(2.27배)와 기본요금 +5,700원이 함께 청구됩니다. GenRank 1위 브랜드조차 최근 1등급 최저 모델이 자사 평균보다 전력을 더 쓰는 사례(공기청정기 9.38kWh &gt; 8.18kWh)와 1등급 내 8~32배 전력 격차가 교차 계산에서 나옵니다.</p>' +
    '</section>';

  const moversAllHtml = '<section class="block movers-all" id="moversAll" aria-label="질문별 이번 주 순위 급변">' +
    '<h2>질문별 이번 주 순위 급변 (전주 ' + esc(statusInfo.prevEdition || '') + ' → ' + esc(weekStart) + ')</h2>' +
    '<ul class="top-list">' + model.moversAll.map((row, i) => '<li><span class="tl-pos">' + (i + 1) + '</span><span class="tl-name"><a href="/q/' + esc(row.slug) + '">' + esc(row.short) + '</a></span>' +
      '<span class="tl-meta">' + (row.top.length ? row.top.map((mv) => esc(mv.name) + ' ' + (mv.delta > 0 ? '▲' + mv.delta : '▼' + Math.abs(mv.delta)) + '(' + mv.prevPos + '→' + mv.pos + '위)').join(' · ') : '변동 없음') + '</span></li>').join('') + '</ul></section>';

  const revisitList = revisitMovers(model);
  const revisitRoster = revisitList.length
    ? '이번 주 변동 ' + revisitList.map((mv) => esc(String(mv.name).replace(/\s*\([^)]*\)\s*$/, '')) + ' ' + (mv.delta > 0 ? '▲' + mv.delta : '▼' + Math.abs(mv.delta))).join('·')
    : '이번 주 순위 변동 없음';
  const prevBadgeLabel = statusInfo.prevEdition ? ('직전 판 ' + esc(statusInfo.prevEdition) + ' 대비') : '직전 판 대비';
  const seasonRule = (month === 7 || month === 8) ? '7~8월 300/450kWh(그 외 200/400kWh)' : month + '월 200/400kWh(7~8월 300/450kWh)';
  const prevWeekLink = statusInfo.prevEdition
    ? ' · <a href="/q/' + encodeURIComponent(slug) + '?week=' + encodeURIComponent(statusInfo.prevEdition) + '">지난주 ' + esc(statusInfo.prevEdition) + ' 판 비교</a>'
    : '';
  const actionLabel = B && B.grade === 1 ? '1등급 대안 모델명 복사' : '자사 최저 전력 모델명 복사';
  const ncNow = Kepco.nextCliff(baseKwh, month);
  const billNextText = ncNow ? (ncNow.label + '까지 ' + Math.max(0, ncNow.kwh - baseKwh) + 'kWh 남음') : '이미 최고 구간';
  const body =
    masthead(weekStart, { cacheEdition: statusInfo.cacheEdition, fetchedAt: statusInfo.fetchedAt, cacheStatus: statusInfo.cacheStatus, categoryKey }) +
    '<main class="wrap">' +
    '<div class="layout">' +
    '<div class="col col-left">' +
    '<section class="hero">' +
    '<p class="hero-lead" id="heroLead">' + esc(copy.heroLead) + '</p>' +
    '<h1 id="h1" data-h1>' + esc(h1Text) + '</h1>' +
    '<p class="revisit" id="revisit">측정주 <time datetime="' + esc(weekStart) + '">' + esc(weekStart) + '</time> · <span class="prev-badge" id="prevBadge">' + prevBadgeLabel + '</span> ' + revisitRoster + ' · ' + month + '월 ' + ((month === 7 || month === 8) ? '300/450kWh' : '200/400kWh') + prevWeekLink + '</p>' +
    '</section>' +

    '<section class="control" id="control" aria-labelledby="controlLabel">' +
    '<form method="get" action="/q/' + encodeURIComponent(slug) + '" class="bill-form" id="billForm">' +
    '<label for="bill">지난달 고지서 금액(원) <span class="bill-hint">— 금액만 알면 kWh를 몰라도 됩니다</span></label>' +
    '<div class="bill-row"><input type="number" id="bill" name="bill" inputmode="numeric" autocomplete="off" min="15000" max="400000" step="10" value="' + delta.before.total + '" aria-describedby="billOut"><button type="submit" class="act ghost bill-go" id="billGo">금액 역산</button></div>' +
    '<input type="hidden" name="month" value="' + month + '">' +
    (added ? '<input type="hidden" name="added" value="' + added + '">' : '') +
    '<p class="bill-out" id="billOut" role="status" aria-live="polite">= <strong id="billKwh">' + baseKwh + '</strong>kWh · <span id="billNext">' + esc(billNextText) + '</span>' + (added ? ' · 보유 가전 누적 ' + added + 'kWh 포함' : '') + (fromBill ? ' <span class="bill-from" id="billFrom">지난달 고지서 ' + fmtWon(fromBill.input) + '원에서 역산' + (fromBill.diff > 0 ? ' · 가장 가까운 금액 ' + fmtWon(fromBill.total) + '원' : '') + '</span>' : '') + '</p>' +
    '</form>' +
    '<form method="get" action="/q/' + encodeURIComponent(slug) + '" class="kwh-form" id="kwhForm">' +
    '<label id="controlLabel" for="kwh">우리 집 평소 월 전기요금: <strong id="billNow">' + fmtWon(delta.before.total) + '원</strong> (<span id="kwhNow">' + baseKwh + '</span>kWh' + (added ? ' · 보유 가전 누적 ' + added + 'kWh 포함' : '') + ')</label>' +
    '<input type="range" id="kwh" name="kwh" min="150" max="600" step="1" value="' + kwh + '" aria-valuemin="150" aria-valuemax="600" aria-valuenow="' + kwh + '" aria-valuetext="' + kwh + 'kWh">' +
    '<div class="ticks" aria-hidden="true"><span>150kWh</span><span>360kWh</span><span>600kWh</span></div>' +
    '<input type="hidden" name="month" value="' + month + '">' +
    (added ? '<input type="hidden" name="added" value="' + added + '">' : '') +
    '<noscript><p><button type="submit" class="act ghost">이 사용량으로 다시 계산</button></p></noscript>' +
    '<p class="cliff-note" id="cliffNote">' + cliffNoteFor(delta.before) + '</p>' +
    '</form>' +
    '</section>' +

    verdictSection +
    '</div>' +

    '<div class="col col-right">' +
    '<section class="receipt" id="receipt" aria-label="월 추가 고지서 영수증">' +
    '<article class="receipt-card" id="receiptCard" data-kea-match="' + esc(spec.method) + '">' +
    '<h2 class="prod-name" id="topName"><a class="genrank-link" href="https://www.genrank.com/ko-kr/e/' + encodeURIComponent(top.slug || '') + '" target="_blank" rel="noopener noreferrer" data-genrank-link>' + esc(name) + '</a></h2>' +
    '<p class="rank-badge">GenRank 추천 1위 <span class="rank-delta" data-prev-rank="' + (prevPos == null ? '' : prevPos) + '">' + esc(rankDeltaText) + '</span></p>' +
    '<p class="prod-spec">공시 월간 소비전력: <strong id="cKwh">' + fmtNum(spec.monthly_kwh, 2) + ' kWh</strong> (효율 <span id="cGrade">' + esc(formatGrade(spec)) + '</span> · <span id="cMatch">' + esc(spec.badge) + '</span> · 공시 N=' + spec.sampleCount + ' 모델)</p>' +
    '<p class="delta-line">▶ 월 추가 청구액: <strong id="deltaVal">' + deltaStr + '</strong> <span class="cliff-tag' + (delta.crossedCliff ? ' is-open' : '') + '" id="cliffTag">' + esc(drill) + '</span> <span class="bill-flow" id="billFlow">' + fmtWon(delta.before.total) + ' → ' + fmtWon(delta.after.total) + '원</span></p>' +
    '<p class="delta-line annual-line">▶ 1년 누적: <strong id="annualDelta">+' + fmtWon(annualA) + '원</strong></p>' +
    '<p class="gap-line">▶ ' + gapSentence + '</p>' +
    labelFlipHtml +
    '<details class="bill-accordion" id="billAccordion">' +
    '<summary>고지서 상세 내역 · 1~5위 · 1등급 대안 모델명 열기</summary>' +
    '<div class="acc-inner">' +
    '<p class="sub" id="sub">' + esc(copy.sub) + '</p>' +
    '<p class="target">월 전기요금 6만~8만 원(300~400kWh) 가구의 가전 결제 직전 고지서 확인용</p>' +
    breakdown +
    '<p class="acc-note">' + keaSource + ' · 측정주 ' + esc(weekStart) + ' · ' + Kepco.TARIFF.quarter + '</p>' +
    altRow +
    topList +
    aliasNote +
    '</div>' +
    '</details>' +
    '</article>' +
    nextActionsHtml +
    revisitBar +
    '<output id="shareText" data-share="' + esc(copy.share) + '" hidden>' + esc(copy.share) + '</output>' +
    '</section>' +

    comboHtml +
    compare +
    '</div>' +

    '<div class="col col-wide">' + crossCards + '</div>' +
    '</div>' +

    facts + defense +
    questionNavHtml(slug, kwh, month) +
    moversAllHtml +
    presetsHtml(slug, copy.share, kwh, month) +
    '<p class="hub-links" style="margin-top:10px"><a href="/e/' + encodeURIComponent(top.slug || '') + '">1위 ' + esc(name) + ' 제원·추이 페이지 →</a>' + (categoryKey ? ' · <a href="/c/' + encodeURIComponent(categoryKey) + '">카테고리 허브</a>' : '') + '</p>' +
    siteIndexHtml() +
    '<p class="states-note" id="statesNote">오류 안내: 응답이 비어 있거나, 응답이 늦거나, 요청 한도를 넘거나, API 오류가 나거나, 오프라인 캐시로 표시할 때마다 안내 문구와 다시 시도 버튼을 보여 줍니다 — <a href="/states">상태별 안내 10가지 화면</a></p>' +
    footerHtml(slug) +
    '</main>' +
    '<script id="page-data" type="application/json">' + JSON.stringify({
      slug, question: questionText, kwh, added, month, baseKwh, topName: name, c: spec.monthly_kwh,
      cliffKwh: delta.cliff ? delta.cliff.kwh : null,
      altModel: B ? B.model : null, bKwh: B ? B.monthly_kwh : null, cKwh: C ? C.monthly_kwh : null, cModel: C ? C.model : null,
      h1: copy.h1Data,
      compare: {
        A: { name: copy.brand + ' 평균', kwh: spec.monthly_kwh, N: spec.sampleCount, n: 1, delta: dA, annual: annualA },
        B: B ? { model: B.model, brand: B.brand, kwh: B.monthly_kwh, grade: B.grade, completedAt: B.completed_at, N: 1, n: 1, delta: db, annual: annualB, saveYear: saveB, kind: B.kind, kindKo: B.kindKo } : null,
        C: C ? { model: C.model, brand: C.brand, kwh: C.monthly_kwh, grade: C.grade, completedAt: C.completed_at, N: 1, n: 1, delta: dc, annual: annualC, saveYear: saveC } : null
      },
      shareText: copy.share, weekStart, cacheEdition: statusInfo.cacheEdition, fetchedAt: statusInfo.fetchedAt, cacheStatus: statusInfo.cacheStatus,
      na: primaryAlt ? { kind: primaryAlt.kind, model: primaryAlt.model, brand: primaryAlt.brand, kwh: primaryAlt.kwh, grade: primaryAlt.grade, save: primaryAlt.save, cat: primaryAlt.cat, no: primaryAlt.no } : null,
      t1: (month === 7 || month === 8) ? 300 : 200,
      t2: (month === 7 || month === 8) ? 450 : 400,
      combo: combo ? { aiKwh: combo.aiKwh, keaKwh: combo.keaKwh, items: combo.items.map((it) => ({ aKwh: it.aKwh, cKwh: it.cKwh })) } : null
    }).replace(/</g, '\\u003c') + '</script>' +
    '<script src="/lib/kepco_tariff.js"></script><script src="/app.js"></script>';

  return pageShell({ title, description, canonical, ogTitle, ogDescription: description, ogImage, ogImageAlt, twitterDescription: description, jsonld: [breadcrumb, faq], page: 'question', body, origin });
}

// KEA 미매칭 / 비가전 등 계산 불가 질문 안내
function renderUnmatchedHtml(model, origin, code) {
  const { slug, kwh, month, weekStart, questionText, ranking } = model;
  const title = questionText + ' | 한 달 뒤 고지서';
  const canonical = origin + '/q/' + encodeURIComponent(slug);
  const coverList = DEMO_QUESTIONS.map((q) => '<li><a href="/q/' + q.slug + '?kwh=' + kwh + '&month=' + month + '">' + esc(q.short) + '</a> — ' + esc(KEA_CAT_KO[q.kea]) + '</li>').join('');
  const body = masthead(weekStart, { categoryKey: model.categoryKey }) +
    '<main class="wrap">' +
    '<h1 data-h1>' + esc(questionText) + '</h1>' +
    '<div class="state-panel" data-error-code="' + esc(code) + '" data-state="' + esc(code) + '">' +
    '<h2>이 질문은 전력 소비 기기가 아니거나 한국에너지공단 공시 전력량이 없습니다</h2>' +
    '<p>이 카테고리는 전력 소비 기기가 아닙니다. 전력 계산이 가능한 가전 카테고리 ' + DEMO_QUESTIONS.length + '개를 추천합니다 — 아래 질문은 GenRank 응답의 AI 추천 상위 ' + Math.min(5, ranking.rows.length) + '개를 보여 주며, 전력량 계산은 공시 품목(제습기·공기청정기·전기진공청소기) 질문에서만 가능합니다.</p>' +
    '<ul>' + coverList + '</ul>' +
    '</div>' +
    '<section class="block"><h2>GenRank AI 추천 상위 5개 (전력량 미커버)</h2><ol class="top-list">' +
    ranking.rows.slice(0, 5).map((r) => '<li><span class="tl-pos">' + r.pos + '위</span><span class="tl-name">' + entityGenrankLink(r.slug, r.name) + '</span><span class="tl-meta">1순위 ' + r.rank1 + '/' + ranking.totalModels + '모델 · 언급 ' + r.models + '/' + ranking.totalModels + ' 모델</span></li>').join('') +
    '</ol></section>' +
    questionNavHtml(slug, kwh, month) + footerHtml(slug) +
    '</main>';
  return pageShell({ title, description: questionText + ' — 한 달 뒤 고지서', canonical, page: 'unmatched', body, origin });
}

// ── /c/:key — 카테고리 허브 ─────────────────────────────────────────────────
async function renderCategoryPage(key, origin) {
  const res = await grFetch('/categories/' + encodeURIComponent(key) + '/questions?language=ko');
  if (!res.ok) return { status: httpStatusForCode(res.code), html: renderErrorPage(res.code, res.status, origin) };
  const data = res.data || {};
  const cat = data.category || {};
  const nameKo = cat.name_ko || key;
  const questions = data.questions || [];
  const known = Object.prototype.hasOwnProperty.call(APPLIANCE_CATEGORY_KO, key);
  const title = nameKo + ' — AI 추천 가전 질문별 월 추가 고지서 | 한 달 뒤 고지서';
  const canonical = origin + '/c/' + encodeURIComponent(key);
  const catDeepLink = '<p class="meta">GenRank 카테고리: <a class="genrank-link" href="https://www.genrank.com/ko-kr/c/' + encodeURIComponent(key) + '" target="_blank" rel="noopener noreferrer" data-genrank-link>https://www.genrank.com/ko-kr/c/' + esc(key) + ' ↗</a></p>';

  if (!known || (CATEGORY_KEA[key] || []).length === 0) {
    // 비가전/미커버 카테고리 안내 분기
    const cover = DEMO_QUESTIONS.map((q) => '<li><a href="/q/' + q.slug + '">' + esc(q.short) + '</a> (' + esc(KEA_CAT_KO[q.kea]) + ')</li>').join('');
    const hubs = Object.keys(APPLIANCE_CATEGORY_KO).filter((k) => (CATEGORY_KEA[k] || []).length).map((k) => '<a href="/c/' + k + '">' + esc(APPLIANCE_CATEGORY_KO[k]) + '</a>').join(' · ');
    const body = masthead(data.meta && data.meta.week_start, { categoryKey: key }) +
      '<main class="wrap"><h1>' + esc(nameKo) + '</h1>' + catDeepLink +
      '<div class="state-panel" data-error-code="KEA_UNMATCHED" data-state="non-appliance">' +
      '<h2>이 카테고리는 전력 소비 기기가 아닙니다</h2>' +
      '<p>전력 계산이 가능한 가전 카테고리 ' + DEMO_QUESTIONS.length + '개를 추천합니다. 질문 목록(' + questions.length + '개)은 참고용으로만 보여 줍니다.</p>' +
      '<ul>' + cover + '</ul><p class="hub-links">가전 카테고리 허브: ' + hubs + '</p></div>' +
      (questions.length ? '<section class="block"><h2>' + esc(nameKo) + ' 질문 ' + questions.length + '개 (전력량 계산 대상 아님)</h2><ul>' + questions.slice(0, 20).map((q) => '<li>' + esc(q.text || q.slug) + ' <span class="meta">/' + esc(q.slug) + '</span></li>').join('') + '</ul></section>' : '') +
      footerHtml() + '</main>';
    return { status: 200, html: pageShell({ title, description: nameKo + ' — 이 카테고리는 전력 소비 기기가 아닙니다. 전력 계산이 가능한 가전 카테고리 3개를 추천합니다.', canonical, ogImage: pageOgPng(origin, 'c-' + key), ogTitle: title, ogDescription: nameKo + ' — 전력 소비 기기가 아닌 카테고리 안내', ogImageAlt: '한 달 뒤 고지서 — ' + nameKo + ' 카테고리 안내', twitterDescription: nameKo + ' 카테고리 안내', page: 'category', body, origin }) };
  }

  // 가전 카테고리: 데모 질문(공시 품목 매핑이 있는 질문)만 주간 판으로 미리보기 계산
  const rows = [];
  let editionWeek = '2026-12-20';
  for (const q of questions) {
    const isCovered = !!keaCategoryForSlug(q.slug);
    if (isCovered && DEMO_BY_SLUG[q.slug]) {
      const m = await buildQuestionModel(q.slug, { kwh: 360, month: 12 });
      if (m.ok && m.delta) {
        editionWeek = m.weekStart || editionWeek;
        rows.push({ slug: q.slug, text: q.text || q.slug, preview: true, delta: m.delta.deltaBill, name: m.top.name, c: m.spec.monthly_kwh, crossed: m.delta.crossedCliff, h1: m.copy ? m.copy.h1 : '' });
        continue;
      }
    }
    rows.push({ slug: q.slug, text: q.text || q.slug, preview: false, covered: isCovered });
  }
  const previews = rows.filter((r) => r.preview).sort((a, b) => b.delta - a.delta);
  const body = masthead(editionWeek, { categoryKey: key }) +
    '<main class="wrap"><h1>' + esc(nameKo) + ' — 질문별 AI 추천 1위 가전의 월 추가 고지서</h1>' + catDeepLink +
    '<p class="sub">GenRank 주간 판(측정주 ' + esc(editionWeek) + ') 응답에서 엔티티 순위를 계산하고, 한국에너지공단 효율등급 공시 전력량을 한전 주택용(저압) 누진 요금에 얹었습니다. 월 360kWh 가구 기준.</p>' +
    (previews.length ? '<section class="block"><h2>누진 폭탄 격차가 큰 질문 (360kWh 기준 월 추가 청구액 순)</h2><ol class="top-list">' +
      previews.map((r) => '<li><span class="tl-pos">+' + fmtWon(r.delta) + '원</span><span class="tl-name"><a href="/q/' + encodeURIComponent(r.slug) + '">' + esc(r.text) + '</a></span><span class="tl-meta">AI 1위 ' + esc(r.name) + ' · 공시 ' + fmtNum(r.c, 2) + 'kWh/월' + (r.crossed ? ' · 400kWh 문턱 돌파' : '') + '</span></li>').join('') +
      '</ol></section>' : '') +
    '<section class="block"><h2>' + esc(nameKo) + ' 질문 ' + questions.length + '개</h2><ul class="qnav-list">' +
    rows.map((r) => '<li><a href="/q/' + encodeURIComponent(r.slug) + '">' + esc(r.text) + '</a>' +
      ' <a class="genrank-link" href="https://www.genrank.com/ko-kr/q/' + encodeURIComponent(r.slug) + '" target="_blank" rel="noopener noreferrer" data-genrank-link>/ko-kr/q/' + esc(r.slug) + ' ↗</a>' +
      (r.preview ? ' <span class="meta">— AI 1위 ' + esc(r.name) + ', 360kWh 기준 +' + fmtWon(r.delta) + '원/월</span>' : (r.covered ? '' : ' <span class="meta">— 이 질문의 품목은 공시 전력량 미커버</span>')) + '</li>').join('') +
    '</ul></section>' +
    '<p class="hub-links">' + DEMO_QUESTIONS.map((q) => '<a href="/q/' + q.slug + '">' + esc(q.short) + '</a>').join(' · ') + '</p>' +
    footerHtml() + '</main>';
  return { status: 200, html: pageShell({ title, description: nameKo + ' 질문별 AI 추천 1위 가전의 공시 소비전력과 한전 누진 요금을 결합한 월 추가 고지서.', canonical, ogImage: pageOgPng(origin, 'c-' + key), ogTitle: title, ogDescription: nameKo + ' 질문별 AI 추천 1위 가전의 월 추가 고지서 (360kWh 기준)', ogImageAlt: '한 달 뒤 고지서 — ' + nameKo + ' 카테고리 질문별 월 추가 고지서', twitterDescription: nameKo + ' 질문별 AI 추천 1위 가전의 월 추가 고지서', page: 'category', body, origin }) };
}

// ── /e/:slug — 엔티티 제원·추이 ─────────────────────────────────────────────
async function findEntityBySlug(slug) {
  // 1) 엔티티 검색에서 정확한 slug
  const search = await grFetch('/entities/search?language=ko&q=' + encodeURIComponent(slug) + '&limit=20');
  if (search.ok && search.data && Array.isArray(search.data.entities)) {
    const hit = search.data.entities.find((e) => e.slug === slug) || search.data.entities.find((e) => e.slug === slug.toLowerCase());
    if (hit) return { id: hit.id, name: hit.name, type: hit.type, description: hit.description || null, website: hit.website || null, source: 'search' };
  } else if (!search.ok && search.code !== 'NOT_FOUND') {
    return { error: search };
  }
  // 2) 검색이 정확 slug를 안 주면(예: 'lg전자' → 'LG전자 서비스' 등) 데모 질문 응답의 엔티티 목록에서 찾는다
  for (const q of DEMO_QUESTIONS) {
    const rr = await grFetch('/questions/' + encodeURIComponent(q.slug) + '/results?language=ko');
    if (!rr.ok) continue;
    const hit = (rr.data.entities || []).find((e) => e.slug === slug);
    if (hit) return { id: hit.id, name: hit.name, type: null, description: null, website: null, source: 'question' };
  }
  return null;
}

async function renderEntityPage(slug, origin) {
  const found = await findEntityBySlug(slug);
  if (found && found.error) {
    return { status: httpStatusForCode(found.error.code), html: renderErrorPage(found.error.code, found.error.status, origin) };
  }
  if (!found || !found.id) return { status: 404, html: renderErrorPage('NOT_FOUND', 404, origin) };
  const ov = await grFetch('/entities/' + encodeURIComponent(found.id) + '/overview?language=ko');
  if (!ov.ok) {
    return { status: httpStatusForCode(ov.code), html: renderErrorPage(ov.code, ov.status, origin) };
  }
  const d = ov.data || {};
  const entity = d.entity || found;
  const week = (d.meta && d.meta.week_start) || '2026-12-20';
  const cats = (d.categories || []).filter((c) => c.rank && c.total).slice(0, 5);
  const topCat = cats[0] || null;
  const trend = d.trend || [];
  const qs = d.questions || [];

  // KEA 제원표: 매칭되는 품목 전부 + 교차 값 + 공시 연도
  const keaBlocks = [];
  for (const cat of KEA_CATS) {
    const m = matchKea(entity.name, cat);
    if (!m) continue;
    const sp = matchSpec(m);
    const kc = KEA_CROSS[cat];
    const rowsKwh = [200, 300, 360, 400, 500].map((k) => {
      const dd = Kepco.deltaForProduct(k, sp.monthly_kwh, 12);
      const dd7 = Kepco.deltaForProduct(k, sp.monthly_kwh, 7);
      return '<tr><td>' + k + 'kWh</td><td>+' + fmtWon(dd.deltaBill) + '원' + (dd.crossedCliff ? ' <strong>(문턱 돌파)</strong>' : '') + '</td><td>' + fmtWon(dd.before.total) + ' → ' + fmtWon(dd.after.total) + '원</td><td>+' + fmtWon(dd7.deltaBill) + '원(7월)</td></tr>';
    }).join('');
    const srcLink = m.method === 'brand'
      ? '<a href="' + KEA.meta.categories[cat].list_url + '" target="_blank" rel="noopener noreferrer">KEA ' + KEA_CAT_KO[cat] + ' 공시 목록 ↗</a>'
      : '<a href="https://eep.energy.or.kr/certification/certi_view_' + KEA_ITEM_NO[cat] + '.aspx?no=' + encodeURIComponent(m.model.no || '') + '" target="_blank" rel="noopener noreferrer">KEA 공시 원문 ↗</a>';
    const crossLine = '교차 통계: ' + KEA_CAT_KO[cat] + ' ' + kc.brandCount + '개 브랜드 · 1등급 ' + kc.grade1Count + '개(' + pct1(kc.grade1Share) + '%)' +
      (kc.grade1Count ? (' · 1등급 범위 ' + fmtKwh(kc.grade1Min) + '~' + fmtKwh(kc.grade1Max) + 'kWh(' + Math.round(kc.grade1Ratio) + '배) · 5등급 ' + kc.grade5Count + '개 중 ' + kc.grade5Below + '개(' + pct1(kc.grade5BelowShare) + '%)가 1등급 중간값 ' + fmt2(kc.grade1Median) + 'kWh보다 저전력') : ' · 1등급 0개 · 모델 ' + fmtNum(kc.modelRatio, 2) + '배') +
      ' · 품목 최저 ' + kc.lowestModel.brand + ' ' + kc.lowestModel.model + ' ' + fmtKwh(kc.lowestModel.monthly_kwh) + 'kWh(' + esc(kc.lowestModel.completed_at || '') + ' 공시, ' + kc.lowestModel.grade + '등급).';
    keaBlocks.push('<section class="block" data-kea-cat="' + cat + '" data-kea-method="' + m.method + '">' +
      '<h2>한국에너지공단 공시 제원 — ' + KEA_CAT_KO[cat] + ' · ' + esc(sp.badge) + '</h2>' +
      '<p class="meta">공시 월간 소비전력 <strong>' + fmtNum(sp.monthly_kwh, 2) + 'kWh/월</strong> · 효율 ' + esc(sp.gradeText) + ' · ' + (m.method === 'brand' ? '표본 ' + sp.sampleCount + '개 모델 평균 · 최신 공시 ' + esc(sp.completedAt || '') : esc(sp.brand) + ' 모델 ' + esc(sp.model || '') + (sp.completedAt ? ' (' + esc(sp.completedAt) + ' 완료)' : '')) + ' · 공시 연도 ' + esc(String(sp.completedAt || '').slice(0, 4)) + ' · ' + srcLink + '</p>' +
      '<p class="meta">' + crossLine + '</p>' +
      '<table class="design-table" data-kea-table><thead><tr><th>우리 집 사용량</th><th>월 추가 청구액 (12월)</th><th>청구액 변화</th><th>7~8월 하계</th></tr></thead><tbody>' + rowsKwh + '</tbody></table>' +
      '<p class="demo-note">한전 주택용(저압) 2026년 4분기 기준 · 라벨 표기 ' + fmtWon(Math.round(sp.monthly_kwh * 160 / 10) * 10) + '원/월(160원/kWh)과 비교됩니다.</p>' +
      '</section>');
  }
  if (!keaBlocks.length) {
    keaBlocks.push('<div class="state-panel" data-error-code="KEA_UNMATCHED"><h2>한국에너지공단 공시 전력량에서 이 엔티티를 찾지 못했습니다</h2><p>제습기·공기청정기·전기진공청소기 공시 목록(모델명·브랜드)에 없는 엔티티입니다. 전력 계산이 가능한 가전 질문 3개를 추천합니다.</p><ul>' + DEMO_QUESTIONS.map((q) => '<li><a href="/q/' + q.slug + '">' + esc(q.short) + '</a></li>').join('') + '</ul></div>');
  }

  const title = entity.name + ' — AI 추천 순위·KEA 공시 제원·월 추가 고지서 | 한 달 뒤 고지서';
  const canonical = origin + '/e/' + encodeURIComponent(slug);
  const body = masthead(week) +
    '<main class="wrap">' +
    '<h1>' + esc(entity.name) + (topCat ? ' — ' + esc(topCat.name_ko) + ' AI 추천 순위 ' + topCat.rank + '위 / ' + topCat.total : '') + '</h1>' +
    '<p class="sub">' + esc(entity.description || '') + '</p>' +
    '<p class="meta">GenRank 엔티티 타입 ' + esc(entity.type || '-') + (entity.website ? ' · 웹사이트 ' + esc(entity.website) : '') + ' · <a class="genrank-link" href="https://www.genrank.com/ko-kr/e/' + encodeURIComponent(slug) + '" target="_blank" rel="noopener noreferrer" data-genrank-link>GenRank 엔티티 페이지 /ko-kr/e/' + esc(slug) + ' ↗</a></p>' +
    (cats.length ? '<section class="block"><h2>카테고리별 순위 (측정주 ' + esc(week) + ')</h2><table class="design-table"><thead><tr><th>카테고리</th><th>순위</th><th>4주 언급</th><th>질문 수</th><th>허브</th></tr></thead><tbody>' +
      cats.map((c) => '<tr><td>' + esc(c.name_ko) + '</td><td>' + c.rank + '위 / ' + c.total + '</td><td>' + (c.mentions_4w == null ? '-' : c.mentions_4w) + '회</td><td>' + (c.questions == null ? '-' : c.questions) + '</td><td><a href="/c/' + encodeURIComponent(c.key) + '">/c/' + esc(c.key) + '</a> · <a class="genrank-link" href="https://www.genrank.com/ko-kr/c/' + encodeURIComponent(c.key) + '" target="_blank" rel="noopener noreferrer" data-genrank-link>GenRank 카테고리 ↗</a></td></tr>').join('') +
      '</tbody></table></section>' : '') +
    (trend.length ? '<section class="block"><h2>주간 순위 추이</h2><ul class="top-list">' + trend.slice(0, 3).map((t) => '<li><span class="tl-pos">' + esc(t.category.name_ko) + '</span><span class="tl-name">' + (t.points || []).map((p) => esc(p.week_start) + ' ' + (p.rank == null ? '-' : p.rank + '위') + '/' + (p.total || '-')).join(' → ') + '</span></li>').join('') + '</ul></section>' : '') +
    (qs.length ? '<section class="block"><h2>이 엔티티가 오른 GenRank 질문</h2><ol class="top-list">' + qs.slice(0, 6).map((q) => '<li><span class="tl-pos">' + (q.mean_rank == null ? '-' : q.mean_rank + '위') + '</span><span class="tl-name"><a href="/q/' + encodeURIComponent(q.slug) + '">' + esc(q.text || q.slug) + '</a></span><span class="tl-meta">4주 포함률 ' + (q.inclusion_rate_4w == null ? '-' : Math.round(q.inclusion_rate_4w * 100) + '%') + ' · ' + esc(q.from_week || '') + '~' + esc(q.to_week || '') + ' · <a class="genrank-link" href="https://www.genrank.com/ko-kr/q/' + encodeURIComponent(q.slug) + '" target="_blank" rel="noopener noreferrer" data-genrank-link>GenRank 질문 원문 ↗</a></span></li>').join('') + '</ol></section>' : '') +
    keaBlocks.join('') +
    questionNavHtml(null, 360, 12) +
    footerHtml() + '</main>';
  return { status: 200, html: pageShell({ title, description: entity.name + ' — GenRank AI 추천 순위와 한국에너지공단 공시 전력량을 결합한 월 추가 전기요금.', canonical, ogImage: pageOgPng(origin, pageOgKeyForEntity(slug) || 'e-unknown'), ogTitle: title, ogDescription: entity.name + ' — GenRank AI 추천 순위 · KEA 공시 제원 · 월 추가 고지서', ogImageAlt: '한 달 뒤 고지서 — ' + entity.name + ' 제원·추이', twitterDescription: entity.name + ' GenRank AI 추천 순위와 KEA 공시 전력량의 월 추가 전기요금', page: 'entity', body, origin }) };
}

// ── /m/:cat/:model — KEA 공시 모델별 전기요금·비교 페이지 (v2.5) ───────────────
function findKeaModel(cat, modelName) {
  const arr = (KEA.models[cat] || []).filter((m) => String(m.model) === String(modelName));
  if (!arr.length) return null;
  arr.sort((a, b) => (a.monthly_kwh - b.monthly_kwh) || ((a.grade == null ? 9 : a.grade) - (b.grade == null ? 9 : b.grade)) || String(a.no || '').localeCompare(String(b.no || '')));
  return arr[0];
}
async function renderModelPage(cat, modelName, origin) {
  if (!KEA_CATS.includes(cat)) return { status: 404, html: renderErrorPage('NOT_FOUND', 404, origin) };
  const m = findKeaModel(cat, modelName);
  if (!m) return { status: 404, html: renderErrorPage('NOT_FOUND', 404, origin) };
  const demoQ = DEMO_QUESTIONS.find((q) => q.kea === cat) || null;
  const qslug = demoQ ? demoQ.slug : null;
  let qm = null;
  if (qslug) {
    const candidate = await buildQuestionModel(qslug, { kwh: 360, month: 12 });
    if (candidate && candidate.ok) qm = candidate;
  }
  const baseKwh = 360, month = 12;
  const d = Kepco.deltaForProduct(baseKwh, m.monthly_kwh, month);
  const aiKwh = qm && qm.spec ? qm.spec.monthly_kwh : null;
  const aiName = qm ? qm.top.name : null;
  const dAI = aiKwh ? Kepco.deltaForProduct(baseKwh, aiKwh, month) : null;
  const saveYear = dAI ? (dAI.deltaBill - d.deltaBill) * 12 : null;
  const gradeText = m.grade != null ? m.grade + '등급' : '등급 없음';
  const catKo = KEA_CAT_KO[cat];
  const catKey = demoQ ? demoQ.category : 'products-home-air';
  const title = m.brand + ' ' + m.model + ' 전기요금 — ' + gradeText + ' · 월 ' + fmt2(m.monthly_kwh) + 'kWh · 360kWh 가구 +' + fmtWon(d.deltaBill) + '원/월 | 한 달 뒤 고지서';
  const description = m.brand + ' ' + m.model + '은 한국에너지공단 공시 월 ' + fmt2(m.monthly_kwh) + 'kWh(' + gradeText + ', ' + (m.completed_at || '') + ' 공시). 우리 집 360kWh에 더하면 ' + d.after.kwh + 'kWh · 월 +' + fmtWon(d.deltaBill) + '원 · 1년 ' + fmtWon(d.deltaBill * 12) + '원' + (saveYear != null ? '. AI 1위 ' + aiName + ' 평균 대비 연 ' + fmtWon(Math.abs(saveYear)) + '원 ' + (saveYear > 0 ? '절약' : '차이') : '') + '.';
  const canonical = origin + '/m/' + encodeURIComponent(cat) + '/' + encodeURIComponent(m.model);
  const ogKey = 'm-' + cat + '-' + String(m.no || '').replace(/[^a-zA-Z0-9]/g, '');
  const ogImage = pageOgPng(origin, ogKey);
  const sl = searchLinksFor(m.brand, m.model);
  const keaUrl = keaModelViewUrl(cat, m.no);
  const rowsKwh = [200, 300, 360, 400, 500].map((k) => {
    const dd = Kepco.deltaForProduct(k, m.monthly_kwh, month);
    const dd7 = Kepco.deltaForProduct(k, m.monthly_kwh, 7);
    return '<tr><td>' + k + 'kWh</td><td>+' + fmtWon(dd.deltaBill) + '원' + (dd.crossedCliff ? ' <strong>(문턱 돌파)</strong>' : '') + '</td><td>' + fmtWon(dd.before.total) + ' → ' + fmtWon(dd.after.total) + '원</td><td>+' + fmtWon(dd7.deltaBill) + '원(7월)</td></tr>';
  }).join('');
  const ml = demoModelLinks().models.filter((x) => x.cat === cat && !(String(x.model) === String(m.model) && String(x.no) === String(m.no)));
  const candPayload = JSON.stringify({ slug: qslug || '', week: (qm && qm.weekStart) || '2026-12-20', model: m.model, brand: m.brand, kwh: m.monthly_kwh, saveYear: saveYear || 0 }).replace(/</g, '\\u003c');
  const candScript = '<script>(function(){var K=\'ttg.cand\',B=document.getElementById(\'mCandBtn\');if(!B)return;var P=' + candPayload + ';function r(){try{return JSON.parse(localStorage.getItem(K)||\'null\')}catch(e){return null}}function mine(){var c=r();return !!(c&&c.slug===P.slug)}function paint(msg){var on=mine();B.setAttribute(\'aria-pressed\',on?\'true\':\'false\');B.textContent=msg||(on?\'살 후보에 담김 (누르면 빼기)\':\'살 후보에 담기\')}B.addEventListener(\'click\',function(){if(mine()){try{localStorage.removeItem(K)}catch(e){}paint(\'살 후보에서 뺐습니다\')}else{P.at=Date.now();try{localStorage.setItem(K,JSON.stringify(P))}catch(e){}paint(\'살 후보에 담았습니다 — 홈에서 이번 주 AI 1위 고지서와 같이 비교합니다\')}});paint()})();</script>';
  const altLinks = ml.length ? '<section class="block"><h2>같은 품목 대안 모델</h2><ul class="top-list">' + ml.map((x) => '<li><span class="tl-pos">' + (x.kind === 'C' ? '최저' : '대안') + '</span><span class="tl-name"><a href="' + modelPageHref(x.cat, x.model) + '">' + esc(x.brand + ' ' + x.model) + '</a></span><span class="tl-meta">공시 ' + fmt2(x.kwh) + 'kWh/월 · ' + (x.grade != null ? x.grade + '등급' : '등급 없음') + '</span></li>').join('') + '</ul></section>' : '';
  const jsonld = [
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: '한 달 뒤 고지서', item: origin + '/' },
      { '@type': 'ListItem', position: 2, name: catKo, item: origin + '/c/' + encodeURIComponent(catKey) },
      { '@type': 'ListItem', position: 3, name: m.brand + ' ' + m.model, item: canonical }
    ] },
    { '@context': 'https://schema.org', '@type': 'Product', name: m.brand + ' ' + m.model, brand: { '@type': 'Brand', name: m.brand }, category: catKo, description: description }
  ];
  const body = masthead((qm && qm.weekStart) || '2026-12-20', { categoryKey: catKey }) +
    '<main class="wrap">' +
    '<nav class="crumbs" aria-label="둘러보기"><a href="/">한 달 뒤 고지서</a> › <a href="/c/' + encodeURIComponent(catKey) + '">' + esc(catKo) + '</a> › ' + esc(m.brand + ' ' + m.model) + '</nav>' +    '<h1 data-model-page="' + esc(cat + '/' + m.model) + '">' + esc(m.brand) + ' ' + esc(m.model) + ' — ' + esc(gradeText) + ' · 월 ' + fmt2(m.monthly_kwh) + 'kWh</h1>' +
    '<p class="sub">한국에너지공단 공시(' + esc(m.completed_at || '') + ' · 품목번호 ' + esc(m.no) + ') · 우리 집 360kWh · 12월 기준 월 +' + fmtWon(d.deltaBill) + '원/월 · 1년 ' + fmtWon(d.deltaBill * 12) + '원 · ' + (d.crossedCliff && d.cliff ? fmtWon(d.cliff.kwh) + 'kWh 누진 절벽 돌파' : '400kWh 문턱까지 ' + d.remainingToCliff + 'kWh') + '</p>' +
    '<p class="meta">출처: GenRank.com 주간 판(측정주 ' + esc((qm && qm.weekStart) || '2026-12-20') + ') · <a href="' + keaUrl + '" target="_blank" rel="noopener noreferrer">KEA 공시 원문 ↗</a>' + (qslug ? ' · <a href="/q/' + qslug + '">질문 페이지 비교 →</a>' : '') + '</p>' +
    '<section class="block"><h2>우리 집 사용량별 월 추가 청구액</h2><table class="design-table" data-model-table><thead><tr><th>우리 집 사용량</th><th>월 추가 청구액 (12월)</th><th>청구액 변화</th><th>7~8월 하계</th></tr></thead><tbody>' + rowsKwh + '</tbody></table>' +
    '<p class="demo-note">한전 주택용(저압) 2026년 4분기 기준 · 라벨 표기 ' + fmtWon(Math.round(m.monthly_kwh * 160 / 10) * 10) + '원/월(160원/kWh)과 비교됩니다.</p></section>' +
    (qm && dAI ? '<section class="block" data-model-compare><h2>AI 추천 1위 ' + esc(aiName) + ' 평균과 비교</h2><p>AI 1위 평균 공시 ' + fmt2(aiKwh) + 'kWh → +' + fmtWon(dAI.deltaBill) + '원/월 · 이 모델 공시 ' + fmt2(m.monthly_kwh) + 'kWh → +' + fmtWon(d.deltaBill) + '원/월 · 연 ' + fmtWon(Math.abs(saveYear)) + '원 ' + (saveYear > 0 ? '절약' : '차이') + '.</p></section>' : '') +
    '<section class="block"><h2>바로 할 일</h2><div class="actions"><a class="act" href="' + esc(sl.naver) + '" target="_blank" rel="noopener noreferrer">네이버에서 최저가 비교 ↗</a><a class="act ghost" href="' + esc(sl.daum) + '" target="_blank" rel="noopener noreferrer">다음에서 최저가 비교 ↗</a><a class="act ghost" href="' + keaUrl + '" target="_blank" rel="noopener noreferrer">KEA 공시 원문 ↗</a><button type="button" class="act ghost" id="mCandBtn" data-cand-btn aria-pressed="false">살 후보에 담기</button></div><p class="na-note">공시 모델명 기준 — 실제 판매명·재고는 네이버·다음 최저가 검색에서 확인하세요. [살 후보에 담기]는 이 기기에 저장되어 홈의 AI 1위 고지서와 같이 비교됩니다.</p>' + candScript + '</section>' +
    altLinks +
    (qslug ? '<p class="hub-links"><a href="/q/' + qslug + '">' + esc(demoQ.short) + ' 질문 페이지로 →</a></p>' : '') +
    siteIndexHtml() + footerHtml(qslug) + '</main>';
  return { status: 200, html: pageShell({ title, description, canonical, ogTitle: title, ogDescription: description, ogImage, ogImageAlt: m.brand + ' ' + m.model + ' 전기요금 — ' + gradeText + ' · 월 ' + fmt2(m.monthly_kwh) + 'kWh', twitterDescription: description, jsonld, page: 'model', body, origin }) };
}

// ── 오류 페이지 ──────────────────────────────────────────────────────────────
function renderErrorPage(code, status, origin) {
  const s = STATE_INFO[code] || STATE_INFO.UPSTREAM_ERROR;
  const body = masthead('') +
    '<main class="wrap"><h1>' + esc(s.title) + '</h1>' + statePanelHtml(code, '') +
    '<p class="hub-links">' + DEMO_QUESTIONS.map((q) => '<a href="/q/' + q.slug + '">' + esc(q.short) + '</a>').join(' · ') + '</p>' +
    footerHtml() + '</main>';
  return pageShell({ title: s.title + ' | 한 달 뒤 고지서', description: s.msg, page: 'error', body, origin, noindex: true });
}

// ── /og/:slug.svg — 질문·kWh별 동적 영수증 카드 (1200×630) ───────────────────
function wrapSvgText(text, maxChars, maxLines) {
  const str = String(text || '');
  const out = [];
  let cur = '';
  for (const ch of Array.from(str)) {
    if (cur.length >= maxChars) { out.push(cur); cur = ''; if (out.length === maxLines) break; }
    cur += ch;
  }
  if (cur && out.length < maxLines) out.push(cur);
  if (out.length === maxLines && out.join('').length < str.length) {
    out[maxLines - 1] = out[maxLines - 1].slice(0, -1) + '…';
  }
  return out;
}
function svgEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

async function renderOgSvg(slug, kwh, month, added) {
  let model = null;
  try { model = await buildQuestionModel(slug, { kwh, month, added }); } catch (e) { model = null; }
  const W = 1200, H = 630;
  let titleLines, topName = '', amount = '', metaLine = '', metaLine2 = '', metaLine3 = '', qText = '';
  if (model && model.ok && model.delta && model.copy) {
    qText = model.questionText;
    const cp = model.copy;
    let summary;
    if (cp.h1Data.variant === 'dehumidifier') summary = cp.brand + ' ' + fmt2(cp.h1Data.aKwh) + 'kWh vs 미언급 최저 ' + fmt2(cp.h1Data.cKwh) + 'kWh · 1년 ' + fmtWon(cp.annualDiffAC) + '원 차이';
    else if (cp.h1Data.variant === 'air_purifier') summary = cp.brand + ' 평균 ' + fmt2(cp.h1Data.aKwh) + 'kWh vs 최근 1등급 최저 ' + fmt2(cp.g1Kwh) + 'kWh · 전력 ' + pct1(cp.pctMore) + '% 더 씀';
    else summary = cp.brand + ' ' + fmt2(cp.h1Data.aKwh) + 'kWh vs 공시 최저 ' + fmt2(cp.h1Data.cKwh) + 'kWh · 1년 ' + fmtWon(cp.annualDiffAC) + '원 차이';
    titleLines = wrapSvgText(summary, 26, 2);
    topName = model.top.name;
    amount = '+' + fmtWon(model.delta.deltaBill) + '원/월';
    metaLine = qText + ' · 우리 집 ' + model.baseKwh + 'kWh 기준';
    metaLine2 = '공시 ' + fmtNum(model.spec.monthly_kwh, 2) + 'kWh · ' + model.spec.badge + ' · ' + model.spec.gradeText;
    metaLine3 = (model.delta.crossedCliff && model.delta.cliff ? model.delta.cliff.kwh + 'kWh 문턱 돌파' : (model.delta.cliff ? model.delta.cliff.kwh + 'kWh 문턱까지 ' + model.delta.remainingToCliff + 'kWh' : '최고 구간')) +
      ' · 측정주 ' + (model.weekStart || '') + ' · 2026년 4분기 기준';
  } else {
    titleLines = ['한 달 뒤 고지서'];
    metaLine = 'GenRank AI 추천 가전 × 한전 주택용(저압) 누진 요금 × 한국에너지공단 공시 전력량';
  }
  const tSpans = titleLines.map((l, i) => '<text x="70" y="' + (150 + i * 52) + '" font-family="Georgia, serif" font-size="42" font-weight="700" fill="#191C1D">' + svgEsc(l) + '</text>').join('');
  const baseY = 150 + (titleLines.length - 1) * 52;
  const svg = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + svgEsc(qText || '한 달 뒤 고지서') + '">' +
    '<rect width="' + W + '" height="' + H + '" fill="#F2EEE5"/>' +
    '<rect x="40" y="36" width="1120" height="558" fill="#FBF8F1" stroke="#191C1D" stroke-width="3"/>' +
    '<rect x="40" y="36" width="1120" height="14" fill="#191C1D"/>' +
    '<text x="70" y="100" font-family="sans-serif" font-size="26" font-weight="700" fill="#C94A26">한 달 뒤 고지서</text>' +
    '<text x="1130" y="100" text-anchor="end" font-family="sans-serif" font-size="22" fill="#565C60">' + svgEsc(model && model.ok ? '측정주 ' + (model.weekStart || '') + ' · 2026년 4분기 기준' : '한전 주택용(저압) 누진 · KEA 공시') + '</text>' +
    tSpans +
    (model && model.ok
      ? '<text x="70" y="' + (baseY + 76) + '" font-family="sans-serif" font-size="26" fill="#3B4042">AI 추천 1위 ' + svgEsc(topName) + '</text>' +
        '<text x="70" y="' + (baseY + 168) + '" font-family="sans-serif" font-size="88" font-weight="700" fill="#9E3618">' + svgEsc(amount) + '</text>' +
        '<text x="70" y="' + (baseY + 212) + '" font-family="sans-serif" font-size="20" fill="#3B4042">' + svgEsc(wrapSvgText(metaLine, 52, 1)[0]) + '</text>' +
        '<text x="70" y="' + (baseY + 242) + '" font-family="sans-serif" font-size="20" fill="#3B4042">' + svgEsc(wrapSvgText(metaLine2, 52, 1)[0]) + '</text>' +
        '<text x="70" y="' + (baseY + 272) + '" font-family="sans-serif" font-size="20" fill="#3B4042">' + svgEsc(metaLine3) + '</text>'
      : '<text x="70" y="330" font-family="sans-serif" font-size="30" fill="#3B4042">' + svgEsc(metaLine) + '</text>') +
    '<text x="70" y="560" font-family="sans-serif" font-size="22" fill="#565C60">citation-lens.onrender.com · GenRank.com API v2 주간 판 · 한국전력공사 주택용(저압) 2026년 4분기</text>' +
    '</svg>';
  return svg;
}

// ── .ics — 계절별 누진 구간 알림 ─────────────────────────────────────────────
function buildRecheckIcs(slug, kwh, month) {
  const now = new Date();
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  // 다음 달 1일 09:00 KST (00:00 UTC)부터 매월 1일 12회
  const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 0, 0, 0));
  const dtstart = next.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const url = SITE_ORIGIN + '/q/' + encodeURIComponent(slug || DEFAULT_SLUG) + '?kwh=' + (kwh || 360) + '&month=' + (month || 12);
  const desc = '한 달 뒤 고지서 — 이번 달 누진 구간 경계(200/400kWh, 7~8월 300/450kWh)와 AI 추천 가전의 예상 월 추가 청구액을 확인하세요. ' + url;
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//한 달 뒤 고지서//citation-lens//KO', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    'UID:recheck-' + (slug || DEFAULT_SLUG) + '-' + (kwh || 360) + '@citation-lens.onrender.com',
    'DTSTAMP:' + stamp,
    'DTSTART:' + dtstart,
    'RRULE:FREQ=MONTHLY;BYMONTHDAY=1;COUNT=12',
    'SUMMARY:한 달 뒤 고지서 — 이번 달 누진 구간과 예상 추가 청구 확인',
    'DESCRIPTION:' + desc.replace(/,/g, '\\,').replace(/;/g, '\\;'),
    'URL:' + url,
    'BEGIN:VALARM', 'TRIGGER:-PT15M', 'ACTION:DISPLAY', 'DESCRIPTION:한 달 뒤 고지서 누진 구간 확인', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', ''
  ].join('\r\n');
}

// ── /states — 10개 상태 블록 ──────────────────────────────────────────────────
async function renderStatesPage(origin) {
  const blocks = [];
  const add = (n, title, inner, note) => blocks.push('<section class="state-block" data-state-block="' + n + '"><h2>' + n + '. ' + esc(title) + '</h2>' + inner + (note ? '<p class="demo-note">' + esc(note) + '</p>' : '') + '</section>');

  // 1 정상(360kWh) — 실제 질문 페이지 조각
  const m1 = await buildQuestionModel(DEFAULT_SLUG, { kwh: 360, month: 12 });
  if (m1.ok) {
    add(1, '정상 — 360kWh · 12월 · ' + m1.top.name,
      '<div class="state-panel" data-state="normal" data-delta="' + m1.delta.deltaBill + '"><h2>' + esc(m1.copy.h1) + '</h2>' +
      '<p>' + esc(m1.copy.sub) + '</p>' +
      '<p>공시 ' + fmtNum(m1.spec.monthly_kwh, 2) + 'kWh/월 · ' + fmtWon(m1.delta.before.total) + ' → ' + fmtWon(m1.delta.after.total) + '원 · 월 +' + fmtWon(m1.delta.deltaBill) + '원 · 연 +' + fmtWon(m1.delta.deltaBill * 12) + '원</p>' +
      '<p>교차 카드: 커버리지 ' + m1.cross.coverage.mentionedBrands + '/' + m1.cross.coverage.totalBrands + '(' + pct1(m1.cross.coverage.mentionPct) + '%) · 1등급 ' + m1.cross.grade.grade1Count + '개(' + pct1(m1.cross.grade.grade1Share) + '%) · 급변 ' + m1.cross.movers.length + '개</p></div>');
  }
  // 2 400kWh 절벽
  const b400 = Kepco.calcKepcoBill(400, 12), b401 = Kepco.calcKepcoBill(401, 12);
  add(2, '400kWh 절벽 — 400→401kWh',
    '<div class="state-panel" data-state="cliff-400"><h2>400kWh → 401kWh: +' + fmtWon(b401.total - b400.total) + '원</h2><p>' + fmtWon(b400.total) + '원(2구간) → ' + fmtWon(b401.total) + '원(3구간, 기본요금 +5,700원 · 307.3원/kWh)</p></div>');
  // 3 1,000kWh 슈퍼유저
  const s1000 = Kepco.calcKepcoBill(1000, 12), s1001 = Kepco.calcKepcoBill(1001, 12);
  add(3, '1,000kWh 슈퍼유저 — 12월 vs 5월',
    '<div class="state-panel" data-state="super-user"><h2>12월 1,000→1,001kWh: +' + fmtWon(s1001.total - s1000.total) + '원 (736.2원/kWh)</h2><p>5월은 슈퍼유저 미적용 — 한계 실단가 ' + Kepco.effectiveRate(1000, 5) + '원/kWh (12월 ' + Kepco.effectiveRate(1000, 12) + '원/kWh)</p></div>');
  // 4 하계 완화
  const s450 = Kepco.calcKepcoBill(450, 7), s451 = Kepco.calcKepcoBill(451, 7);
  add(4, '하계 완화 — 7~8월 300/450kWh',
    '<div class="state-panel" data-state="summer"><h2>7월 450kWh(2구간) → 451kWh(3구간): +' + fmtWon(s451.total - s450.total) + '원</h2><p>구간 300/450kWh로 완화 · 7월 401kWh는 아직 2구간(' + b401.tier + '구간 아님)</p></div>');
  // 5 비가전 카테고리
  add(5, '비가전 카테고리 안내',
    '<div class="state-panel" data-state="non-appliance"><h2>이 카테고리는 전력 소비 기기가 아닙니다</h2><p>전력 계산이 가능한 가전 카테고리 3개를 추천합니다 — <a href="/c/services-rental">/c/services-rental</a> 같은 비가전 카테고리는 이 안내로 분기합니다.</p><p><a href="/c/services-rental">/c/services-rental 로 확인 →</a></p></div>');
  // 6 API 지연/오류
  add(6, 'API 지연/오류 (TIMEOUT · UPSTREAM_ERROR · 429)',
    statePanelHtml('TIMEOUT', '') + statePanelHtml('UPSTREAM_ERROR', '') + statePanelHtml('RATE_LIMITED', ''));
  // 7 빈 응답
  add(7, '빈 응답 (EMPTY)', statePanelHtml('EMPTY', ''));
  // 8 KEA 미매칭(브랜드 평균 폴백)
  const fb = matchKea('LG전자', 'dehumidifier');
  add(8, 'KEA 브랜드 평균 폴백 뱃지',
    '<div class="state-panel" data-state="kea-fallback"><h2>브랜드 공시 모델 평균(' + (fb ? fb.avg.sample_count : 0) + '개 모델)</h2>' +
    (fb ? '<p>' + esc(fb.method_ko) + ' — 매칭 브랜드 ' + esc(fb.brand) + ' · 공시 월 ' + fmtNum(fb.monthly_kwh, 2) + 'kWh/월 · 효율 평균 ' + fb.avg.grade_avg + '등급 · 최근 등록 ' + esc(fb.avg.latest_completed_at) + '</p>' : '') +
    '<p>모델명이 엔티티 이름에 없거나 일치하지 않으면 브랜드 공시 평균으로 폴백합니다. 브랜드도 없으면 비가전/미커버 안내로 분기합니다(위 5번).</p></div>');
  // 9 404
  add(9, '404 — 없는 질문', statePanelHtml('NOT_FOUND', ''));
  // 10 STALE_CACHE — 오프라인 캐시 폴백
  const pe = EditionCache.peekEdition() || {};
  add(10, '오프라인 캐시 폴백 (STALE_CACHE)',
    '<div class="state-panel" data-error-code="STALE_CACHE" data-state="stale-cache"><h2>오프라인 캐시 기준 ' + esc(pe.edition || '2026-12-20') + ' · 새 주 자동 갱신 활성</h2>' +
    '<p>' + esc(STATE_INFO.STALE_CACHE.msg) + '</p>' +
    '<p>A. AI 1위 브랜드 공시 평균 · B. 같은 브랜드 최근 24개월 1등급 최저(없으면 같은 브랜드 최저) · C. 품목 전체 최저 전력 모델 — 세 열과 교차 카드 3종을 마지막 저장 주간 판으로 그대로 렌더합니다.</p></div>');

  const body = masthead('2026-12-20') +
    '<main class="wrap"><h1>/states — 10개 상태 분기</h1>' +
    '<p class="sub">정상 · 400kWh 절벽 · 1,000kWh 슈퍼유저 · 하계 완화 · 비가전 카테고리 · API 지연/오류 · 빈 응답 · KEA 미매칭(브랜드 평균 폴백) · 404 · 오프라인 캐시 폴백(STALE_CACHE)</p>' +
    blocks.join('') + footerHtml() + '</main>';
  return pageShell({ title: '/states — 10개 상태 분기 | 한 달 뒤 고지서', description: '한 달 뒤 고지서가 처리하는 10개 상태: 정상·누진 절벽·슈퍼유저·하계 완화·비가전·API 오류·빈 응답·KEA 폴백·404·오프라인 캐시 폴백', canonical: origin + '/states', ogImage: pageOgPng(origin, 'states'), ogTitle: '/states — 10개 상태 분기 | 한 달 뒤 고지서', ogDescription: '정상·400kWh 절벽·1,000kWh 슈퍼유저·하계 완화·비가전·API 오류·빈 응답·KEA 폴백·404·STALE_CACHE 10개 상태 안내 화면', ogImageAlt: '한 달 뒤 고지서 — 10개 상태 분기 안내', twitterDescription: '한 달 뒤 고지서 10개 상태 분기 안내 화면', page: 'states', body, origin });
}

// ── /design — 토큰·대비·모바일 규격 ───────────────────────────────────────────
function renderDesignPage(origin) {
  const tokens = [
    ['--paper', '#F2EEE5', '종이 바탕'], ['--paper-2', '#E7E1D3', '보조 바탕'],
    ['--card', '#FBF8F1', '영수증 카드 바탕'], ['--ink', '#191C1D', '본문 잉크 — paper 대비 14.80:1'],
    ['--ink-2', '#3B4042', '보조 잉크 — paper 대비 9.08:1'], ['--muted', '#565C60', '주석 — paper 대비 5.86:1'],
    ['--accent', '#C94A26', '주홍 포인트 — paper 대비 4.04:1 (테두리·포인트)'], ['--accent-dark', '#9E3618', '주홍 진한 — paper 대비 6.06:1 (본문 텍스트 · 카드 기준 6.61:1)'],
    ['--rule', '#C9C1AE', '괘선'], ['--ok', '#2F5D3A', '성공 문구']
  ].map((t) => '<div class="swatch"><i style="background:' + t[1] + '"></i>' + t[0] + '<br>' + t[1] + '<br>' + esc(t[2]) + '</div>').join('');

  const shots = [
    ['/docs/mobile-home.png', 'mobile-home.png', '390×844 · 103,429 bytes', 'GET / 첫 화면 — masthead(출처: GenRank.com) → #heroLead 한 줄 → H1 → #revisit → 지난달 고지서 금액 입력 #bill + 금액 역산 결과 → 슬라이더 → #verdict 판정 밴드(안에 D-day #ddayLine) + 아날로그 전력계 #meterSvg·스위치 #powerBtn·주홍 도장 #stamp → 영수증 월 추가 청구액(+19,990원/월)까지 844px 안'],
    ['/docs/mobile-power.png', 'mobile-power.png', '390×844 · 105,997 bytes', '[AI 1위 LG전자 제습기 켜기 ▶] 클릭 후 — 원반 회전·바늘 360→409kWh 이동·400kWh 절벽 돌파 주홍 도장 #stamp(data-stamped=1)·에너지효율 라벨 자동 뒤집힘'],
    ['/docs/mobile-label.png', 'mobile-label.png', '390×844 · 76,714 bytes', 'v2.5 에너지효율 라벨 뒤집기 뒤 — 같은 제품, 한전 고지서엔 +19,990원/월 · 400kWh 문턱 돌파(+1단계) · 3구간 363원/kWh · 기본요금 +5,700원 · 라벨보다 월 +12,200원 · 바로 할 일 #nextActions'],
    ['/docs/mobile-bill.png', 'mobile-bill.png', '390×844 · 86,863 bytes', '영수증 카드(+19,990원/월 · +239,880원) · 라벨 앞면(법정 환산 160원/kWh · 월 7,790원) · [라벨 뒤집어 실제 고지서 보기 ▸] · 고지서 상세 내역 접기 · 바로 할 일 #nextActions'],
    ['/docs/mobile-actions.png', 'mobile-actions.png', '390×844 · 83,730 bytes', 'v2.5 결과를 본 뒤 바로 할 일 — 대안 모델(LG전자 DQ136MWRA · 연 144,120원 절감) 네이버·다음·KEA 비교 · [살 후보에 담기] 클릭 상태 · 한전 파워플래너·주택용 에너지캐시백 · 가족 공유(PNG·폰 공유·링크)'],
    ['/docs/desktop-1440.png', 'desktop-1440.png', '1440×900 · 203,165 bytes', '45/55 2열(좌 col-left: 히어로·금액 역산기·슬라이더·판정 밴드·전력계 / 우 col-right: 영수증·라벨 뒤집기·바로 할 일·#revisitBar·#combo·A/B/C) — 행 높이 공유 없이 두 열이 각자 흐름'],
    ['/docs/mobile-question.png', 'mobile-question.png', '390×844 · 104,233 bytes', '/q/air-purifiers-offer-value-money-ko — 질문별 H1·heroLead·meta · [AI 1위 위닉스 공기청정기 켜기 ▶] 스위치·전력계 · D-day D-147'],
    ['/docs/mobile-states.png', 'mobile-states.png', '390×844 · 58,345 bytes', '/states 오류 안내 블록 — role="alert" + [다시 시도] 버튼'],
    ['/docs/receipt-paper.png', 'receipt-paper.png', '1080×1350 · 214,984 bytes', '[가족에게 보낼 종이 고지서 저장 (PNG)] 다운로드 결과 — Canvas 미색 종이(#F2EEE5)·먹색 활자(#191C1D)·주홍 도장(#C94A26) 1080×1350 PNG']
  ].map((s) => '<figure class="shot"><img src="' + s[0] + '" alt="' + esc(s[4] + ' — ' + s[2]) + '" loading="lazy"><figcaption>' + esc(s[1] + ' (' + s[2] + ')') + '<br>' + esc(s[4]) + '</figcaption></figure>').join('');

  const asciiMap = [
    '┌─────────────────────────────────────────┐  y=0',
    '│ 한 달 뒤 고지서                          │  .masthead 85.4',
    '│ 출처: GenRank.com · 2026-12-20주 캐시     │  .status-line 12px (2줄)',
    '│ 새 주 자동 갱신 활성 · KEA 4,650모델      │',
    '│ 기준주 2026-12-20 카테고리 ↗ · 2026년 4분기 기준 │  .meta',
    '├─────────────────────────────────────────┤  y=85.4',
    '│ AI 추천이 숨긴 누진세 고지서 판독기        │  #heroLead 13.76px/1.35 (1줄) · y=89.4→108',
    '│ 360kWh에 AI 1위 LG전자 제습기 더하면     │  H1 20px/1.28 (2줄) · y=116→167.2',
    '│ 400kWh 돌파 — 1년 181,080원 차이          │',
    '│ 측정주 2026-12-20 · [직전 판 2026-12-13 대비] 이번 주 변동 LG전자 ▲1·LG 휘센 ▼4·신일 ▲2 │  #revisit 11.52px (2줄) · y=171.2→203.2',
    '│ · 12월 200/400kWh · 지난주 2026-12-13 판 비교 │',
    '├─────────────────────────────────────────┤  y=212.2',
    '│ 지난달 고지서 금액(원) [ 73220 ] [금액 역산] │  #billForm · #bill y=254.8→300.8 (48px 터치)',
    '│ = 360kWh · 400kWh까지 40kWh 남음          │  #billOut 13.44px · y=304.8→325.6',
    '│ 우리 집 평소 월 전기요금: 73,220원 (360kWh) │  #control label 14.08px (1줄)',
    '│ [========●==========================]    │  썸 48×48px',
    '│ *400kWh 초과 시 기본요금 +5,700원 & 단가 307.3원(세후 약 363원) 구간 진입 │  #control 하단 y=457',
    '├─────────────────────────────────────────┤  y=456.1',
    '│ [판정: 넘음] AI 추천 가전 3종 조합 63.79kWh를 그대로 들이면 424kWh — 400kWh 누진 절벽 돌파 │  #verdict-line 12.8px (2줄)',
    '│ KEA 효율 3종 382kWh · 2구간 유지 · 1년 차이 237,000원 │  #verdict-sub 11.68px (1줄)',
    '│ D-25 · 이 제품을 쓰면 25일 뒤 400kWh 돌파 · 하루 1.62kWh │  #ddayLine 11.84px · y=539.9→554.3',
    '│ ┌아날로그 전력계┐ [ AI 1위 LG전자 제습기 켜기 ▶ ] │  #meterSvg 124×90 · #powerBtn 46px · y=558.3→604.3',
    '│ │ 360 400 절벽 600│ 360 → 409kWh · 400kWh 돌파     │  #meterReadout 11.52px',
    '│ │  ◔ 원반   │ [ 400kWh 돌파 · +19,990원/월 ] 도장 │  #stamp y=621.1→656.8 · #meterSvg 하단 648.3',
    '├─────────────────────────────────────────┤  #verdict 하단 y=657.6',
    '│ LG전자 ↗ (GenRank 추천 1위 · ▲1계단)      │  .receipt-card #FBF8F1 y=642.8→1082.2',
    '│ ▶ 월 추가 청구액: +19,990원/월 [400kWh 누진 3구간 돌파] │  #deltaVal 23.2px · 하단 y=820.5 (≤844)',
    '│ ▶ 1년 누적: +239,880원                   │  #annualDelta 하단 y=865.5',
    '│ ▶ 라벨 표기(7,790원)보다 매달 +12,200원 더 청구됩니다. │  .gap-line y=868.6→885.9',
    '│ [에너지효율 라벨 (법정 환산 160원/kWh) 월 7,790원] │  #labelFlip 894.2→1018.5 (뒤집기 버튼 #labelFlipBtn)',
    '│ [라벨 뒤집어 실제 고지서 보기 ▸] → 뒤집으면 +19,990원/월 · 라벨보다 월 +12,200원 │',
    '│ [+] 고지서 상세 내역 · 1~5위 · 1등급 대안 모델명 열기 │  summary 44px · 하단 y=1071.5',
    '├─────────────────────────────────────────┤  #nextActions top y=1088.5',
    '│ 결과를 본 뒤 바로 할 일                   │  .next-actions',
    '│ 1 더 가벼운 대안으로 바꾸기 — LG전자 DQ136MWRA · 연 144,120원 절감 │  #naModel · #naSave',
    '│ [ 네이버에서 최저가 비교 ↗ ]              │  #naNaver full width · 하단 1230.3',
    '│ [ 살 후보에 담기 ]                        │  #candBtn full width · localStorage ttg.cand',
    '│ [ 다음에서 최저가 비교 ↗ ] [ KEA 공시 원문 ↗ ] │  #naDaum · #naKea 2열 · 하단 1332.6',
    '│ 1등급 대안 모델명 복사 · 이 모델 제원표 → │  #copyAltBtn · #naModelPage(/m/dehumidifier/DQ136MWRA)',
    '│ 2 400kWh 넘기 전에 한전에서 사용량 확인·신청 │  [한전 파워플래너] [주택용 에너지캐시백] · .ics 링크',
    '│ 3 가족에게 고지서 보내기                  │  [PNG 저장] · [폰으로 바로 공유] · [링크 공유] · 문장 복사',
    '├─────────────────────────────────────────┤  #nextActions 하단 y=1852.8',
    '│ 우리 집 가전 합산에 담기 (+48.70kWh → 409kWh) · 이 기기에 저장 · 살 후보 · 7~8월엔 같은 409kWh도 +12,630원/월 │  #revisitBar 11.2px · y=1855.8→1964.8',
    '├─────────────────────────────────────────┤',
    '│ #combo AI 추천 3종 세트 vs KEA 효율 상위 3종 세트 — 1개월·1년 고지서 2장 대조 │  인라인 SVG ① #cliffGaugeSvg y=2112.5→2176.5 · ② #receiptCompareSvg y=2714.9→2812.9',
    '└─────────────────────────────────────────┘  scrollWidth 390 (320·360·430·768·1440 모두 넘침 0px)',
    '실측: scripts/phone-audit.cjs · capture_mobile.py (Playwright Chromium · viewport 390×844 · deviceScaleFactor 1) getBoundingClientRect() — 위 y는 모두 실측값과 1px 일치'
  ].join('\n');

  const body = masthead('2026-12-20') +
    '<main class="wrap"><h1>/design — 한 달 뒤 고지서 디자인 명세</h1>' +
    '<p class="sub">영수증·지로 용지 콘셉트: 종이 바탕(#F2EEE5), 잉크(#191C1D), 주홍(#C94A26). 그라데이션 0 · 유리 효과(backdrop-filter) 0 · 이모지 0 · 웹폰트 0(시스템 폰트만).</p>' +

    '<section class="block" id="designShots"><h2>실제 스크린샷 9장 (390×844 7장 · 1440×900 1장 · 1080×1350 1장 · deviceScaleFactor 1)</h2>' +
    '<div class="design-shots">' + shots + '</div>' +
    '<p class="demo-note">모두 <code>/docs/*.png</code> 정적 서빙(server.js STATIC_ALLOW · Content-Type image/png). 절대 URL: https://citation-lens.onrender.com/docs/mobile-home.png · https://citation-lens.onrender.com/docs/mobile-power.png · https://citation-lens.onrender.com/docs/mobile-label.png · https://citation-lens.onrender.com/docs/mobile-bill.png · https://citation-lens.onrender.com/docs/mobile-actions.png · https://citation-lens.onrender.com/docs/desktop-1440.png · https://citation-lens.onrender.com/docs/mobile-question.png · https://citation-lens.onrender.com/docs/mobile-states.png · https://citation-lens.onrender.com/docs/receipt-paper.png</p></section>' +

    '<section class="block" id="designAscii"><h2>390×844 실측 배치도 (getBoundingClientRect y값)</h2>' +
    '<pre class="ascii-map">' + esc(asciiMap) + '</pre></section>' +

    '<section class="block"><h2>컬러 토큰</h2><div class="design-swatches">' + tokens + '</div></section>' +
    '<section class="block"><h2>타이포·레이아웃</h2><table class="design-table"><tbody>' +
    '<tr><th>제목</th><td>Georgia / Nanum Myeongjo / Noto Serif KR (시스템) · H1 clamp(1.25rem, 4.8vw, 1.85rem) · line-height 1.32 · ≤390px 1.25rem(20px)/1.28 · 2줄 · #deltaVal 모바일 1.45rem(23.2px)</td></tr>' +
    '<tr><th>본문</th><td>Apple SD Gothic Neo / Malgun Gothic / Noto Sans KR · 15px · line-height 1.55 · 768px 이상 16px</td></tr>' +
    '<tr><th>#heroLead</th><td>모바일 .86rem(13.76px)/1.35 · 1줄 — AI 추천이 숨긴 누진세 고지서 판독기 (서비스 정체성 한 줄 · 슬라이더를 움직여도 문구 고정)</td></tr>' +
    '<tr><th>#revisit</th><td>11.52px(.72rem)/1.3 · 2줄 — 측정주 · #prevBadge 직전 판 2026-12-13 대비 · 이번 주 변동(▲▼) · 12월 200/400kWh · 지난주 판 비교</td></tr>' +
    '<tr><th>금액 역산기 #billForm</th><td>지난달 고지서 금액(원) number 입력(48px · 17.28px tabular-nums) + [금액 역산] → 한전 2026 Q4 요금표로 이진 탐색 역산(kwhForBill) · 결과 줄 #billOut "= 360kWh · 400kWh까지 40kWh 남음" · SSR ?bill=73220 → 200 OK 360kWh · 슬라이더 조작 시 금액 입력값 동기화</td></tr>' +
    '<tr><th>#verdict · 전력계 #meterBox</th><td>슬라이더 바로 아래·영수증 위 판정 밴드 — border-top 4px #9E3618 · [판정: 넘음] 태그 배경 #9E3618/글자 #F2EEE5 · 본문 12.8px 2줄 + 서브 11.68px 1줄 · D-day #ddayLine 11.84px(이 제품을 쓰면 25일 뒤 400kWh 돌파 · 하루 1.62kWh) · 슬라이더 336→안 넘음 / 337→넘음 / 400 초과→이미 3구간 동적 전환</td></tr>' +
    '<tr><th>아날로그 전력계 · 주홍 도장</th><td>인라인 SVG #meterSvg 132×96(viewBox · 390px 에서 124×90) — 원형 눈금 150~600kWh · 400 절벽 눈금 #9E3618 · 바늘 #meterNeedle rotate(-8°→18.1°) · 회전 원반 #meterDisc · [AI 1위 LG전자 제습기 켜기 ▶] #powerBtn(46~48px) 클릭 → 1초 rAF 바늘 360→409kWh · 0.78초 뒤 #stamp.is-stamped 주홍 도장 "400kWh 돌파 · +19,990원/월" 쾅(rotate(-4deg) scale 2.6→0.9→1, prefers-reduced-motion 해제) · 정적 HTML에도 도장 문구 텍스트 존재</td></tr>' +
    '<tr><th>#labelFlip · 에너지효율 라벨 뒤집기</th><td>영수증 .gap-line 아래 2면 카드 — 앞: 에너지효율 라벨 (법정 환산 160원/kWh) 월 7,790원 · 공시 48.70kWh/월 · 평균 2.61등급 / 뒤: 같은 제품, 한전 고지서엔 +19,990원/월 · 400kWh 문턱 돌파(+1단계) · 3구간 363원/kWh · 기본요금 +5,700원 · 라벨보다 월 +12,200원 · [라벨 뒤집어 실제 고지서 보기 ▸] #labelFlipBtn(44px) · 스위치 #powerBtn 을 켜면 자동으로 뒤집히고 끄면 원복 · 슬라이더 조작 시 값 갱신</td></tr>' +
    '<tr><th>#nextActions · 결과를 본 뒤 바로 할 일</th><td>영수증 바로 아래 3단 블록 — ① 1 더 가벼운 대안으로 바꾸기(#naModel · #naSave · 네이버(https://search.naver.com/search.naver)·다음·KEA 공시 원문 CTA · [살 후보에 담기] #candBtn → localStorage ttg.cand · 모델 제원표 #naModelPage) ② 400kWh 넘기 전에 한전에서 사용량 확인·신청(한전 파워플래너 #naPower https://pp.kepco.co.kr/ · 주택용 에너지캐시백 #naCashback https://en-ter.co.kr/ec/main/main.do · 매월 1일 누진 구간 알림 .ics) ③ 가족에게 고지서 보내기(PNG 1080×1350 · 폰으로 바로 공유 #nativeShareBtn Web Share API/폴백 · 고지서 링크 공유 · 공유 문장 · GenRank 원문)</td></tr>' +
    '<tr><th>#combo</th><td>영수증 아래·A/B/C 위 2열 — AI 추천 3종 세트(63.79kWh→424kWh +25,420원/월·연 305,040원) vs KEA 효율 상위 3종 세트(22.39kWh→382kWh +5,670원/월·연 68,040원) · 차이 237,000원 · 따로 산 합 23,850원/월 대비 +1,570원/월 · 인라인 SVG ① #cliffGaugeSvg(358×64 · 150~600kWh 축 · 200 점선 · 400 절벽 실선 · 기준/KEA/AI 3층 막대) + SVG ② #receiptCompareSvg(358×98 · rcAiBar w=204 · rcKeaBar w=45.5 · rcGapText 차이 237,000원)</td></tr>' +
    '<tr><th>#revisitBar</th><td>11.2px(.7rem)/1.25 · 영수증 카드 바로 아래 · &lt;details&gt; 밖 — ① 보유 가전 합산 담기(?added= · localStorage ttg.added) + 7~8월 하계 예고(+12,630원/월 · 12월 대비 -7,360원) ② 주간 1위 교체 델타 #swapLine (직전 판 1위 → 이번 주 1위 · 고지서 ±원/월) ③ 재방문 스냅샷 #visitLine (localStorage ttg.snap · 같은 주 재방문/새 측정주 1위 교체 시 고지서 델타) ④ 교차 티저 → #crossCards</td></tr>' +
    '<tr><th>종이 고지서 PNG</th><td>[가족에게 보낼 종이 고지서 저장 (PNG)] #sharePngBtn(48px) → Canvas 1080×1350 미색 종이(#F2EEE5)·먹색 활자(#191C1D)·주홍 도장(#C94A26 rotate -0.13rad) · 파일명 한달뒤고지서_{kwh}kWh.png · 현재 슬라이더 값 기준 재계산</td></tr>' +
    '<tr><th>숫자</th><td>font-variant-numeric: tabular-nums (.receipt-num · .breakdown dd · .delta-line · .gap-line)</td></tr>' +
    '<tr><th>간격 토큰</th><td>--space-xs 8px · --space-sm 12px · --space-md 16px · --space-lg 28px · main 좌우 여백 16px</td></tr>' +
    '<tr><th>컨테이너</th><td>.wrap 1열(모바일) → 1024px+ .layout 45% / 55% 2열 — .col-left(히어로·금액 역산기·슬라이더·판정 밴드·전력계) / .col-right(영수증·PNG 저장·#revisitBar·액션·#combo·A/B/C) · .col-wide(교차 카드)는 전체 폭 → 1280px+ main max-width 1160px 중앙 정렬</td></tr>' +
    '<tr><th>브레이크포인트</th><td>@media (max-width:640px) 단일 열 · @media (max-width: 390px) h1 1.15625rem/1.28 · @media (min-width: 768px) .compare-grid 3열·.combo-grid 2열 · @media (min-width: 1024px) 45/55 그리드 · @media (min-width: 1280px) 1160px</td></tr>' +
    '<tr><th>모바일 390×844</th><td>overflow-x: clip(scrollWidth 390) · input[type=range] 높이 48px · 썸 48×48px · 링크·summary·버튼 min-height 44px(버튼 48px) · footer padding-bottom: calc(20px + env(safe-area-inset-bottom)) · details 접힘 기본</td></tr>' +
    '<tr><th>첫 화면 hero</th><td>#heroLead + H1 + #revisit 3요소만 · .sub·.target은 영수증 &lt;details class="bill-accordion"&gt; 안 · #statesNote는 footer 바로 위 평문 안내(/states 링크) · 증거 문장(#evidence)은 홈에서 제외하고 이 /design 페이지에만 유지</td></tr>' +
    '<tr><th>영수증 접기</th><td>&lt;details&gt; 안에는 요금 명세 6행 · 상위 1~5위 · 별칭 각주 · 1등급 대안 모델명만 · 계절 전환·보유 가전 합산·.ics 링크 중복 없음(#revisitBar 1회 · 액션 버튼 1회)</td></tr>' +
    '<tr><th>교차 카드</th><td>.cross-card 는 1px solid var(--ink) + border-top: 4px solid var(--accent) + ①②③ 번호 표기 — 한쪽에 색 띠를 두른 카드(border-left 5px) 0건 (판정 밴드·조합 카드 .combo-a/.combo-b 도 border-top 4px)</td></tr>' +
    '<tr><th>OG 이미지</th><td>og:image · twitter:image = 질문 페이지 <code>/og/{slug}.png</code> · 카테고리 <code>/og/p/c-*.png</code> · 엔티티 <code>/og/p/e-*.png</code> · 모델 <code>/og/p/m-*.png</code> · <code>/og/p/states.png</code> · <code>/og/p/design.png</code> (모두 1200×630 PNG · og:image:type image/png · 페이지별 전용 그림 15장) · 첫 화면 액션 영역에는 두지 않고 &lt;details class="presets"&gt; 안에 width=240 미리보기 img</td></tr>' +
    '<tr><th>주간 판 상태줄</th><td><b>출처: GenRank.com</b> · 2026-12-20주 캐시 · 새 주 자동 갱신 활성 · KEA 4,650모델 · data-cache-edition · data-fetched-at · data-cache-status</td></tr>' +
    '<tr><th>접근성</th><td>aria-labelledby / aria-valuetext(슬라이더) · role=status(toast) · role=alert(오류 상태 패널) · details/summary 네이티브 접기 · 대비 14.80:1(ink/paper)</td></tr>' +
    '</tbody></table></section>' +

    '<section class="block" id="designMeasure"><h2>390×844 실측치 (scripts/phone-audit.cjs · capture_mobile.py · getBoundingClientRect)</h2><table class="design-table"><thead><tr><th>요소</th><th>실측</th><th>목표</th></tr></thead><tbody>' +
    '<tr><td>#heroLead</td><td>1줄 · y=89.4 → 108 (13.76px)</td><td>1줄</td></tr>' +
    '<tr><td>H1</td><td>2줄 · y=116 → 167.2 (20px/1.28)</td><td>≤ 3줄</td></tr>' +
    '<tr><td>#revisit</td><td>2줄 · y=171.2 → 218.2</td><td>≤ 3줄</td></tr>' +
    '<tr><td>#control (금액 역산 폼 + 슬라이더) 하단</td><td>y=457 (top y=212.2) · #bill 254.8→300.8 (48px) · #billOut 304.8→325.6</td><td>844px 안</td></tr>' +
    '<tr><td>#verdict 하단 · D-day #ddayLine</td><td>y=657.6 (top y=461) · #verdict-line 3줄 + #verdict-sub 1줄 · #ddayLine y=539.9→554.3 · 스위치 ON 시 #lfInline 1줄(→ #deltaVal 하단 841.9)</td><td>844px 안</td></tr>' +
    '<tr><td>아날로그 전력계 #meterSvg · 스위치 #powerBtn · 주홍 도장 #stamp</td><td>124×90 · y=558.3→648.3 · #powerBtn 하단 604.3 · #stamp y=621.1→656.8</td><td>844px 안</td></tr>' +
    '<tr><td>#deltaVal 하단</td><td>y=820.5 (23.2px)</td><td>≤ 844px</td></tr>' +
    '<tr><td>#annualDelta 하단</td><td>y=865.5</td><td>첫 화면 바로 아래</td></tr>' +
    '<tr><td>라벨 뒤집기 #labelFlip</td><td>y=894.2 → 1018.5 (앞/뒤 2면 · 버튼 44px)</td><td>—</td></tr>' +
    '<tr><td>영수증 summary 하단</td><td>y=1071.5 (top 1028.5 · 44px)</td><td>—</td></tr>' +
    '<tr><td>바로 할 일 #nextActions</td><td>y=1088.5 → 1852.8 (3단 · 액션 9개 · 2열 행 y=1332.6)</td><td>—</td></tr>' +
    '<tr><td>종이 고지서 PNG 버튼 #sharePngBtn 하단</td><td>y=1710.8 (top 1666.8 · 48px)</td><td>—</td></tr>' +
    '<tr><td>#revisitBar</td><td>top y=1855.8 → 1964.8</td><td>—</td></tr>' +
    '<tr><td>인라인 SVG ① #cliffGaugeSvg (#combo 안)</td><td>358×64 · y=2112.5 → 2176.5</td><td>—</td></tr>' +
    '<tr><td>인라인 SVG ② #receiptCompareSvg</td><td>358×98 · y=2714.9 → 2812.9</td><td>—</td></tr>' +
    '<tr><td>가로 넘침</td><td>scrollWidth 390 (320×700 · 360×800 · 390×844 · 430×932 · 768×1024 · 1440×900 모두 0px) · overflow-x: clip</td><td>0px</td></tr>' +
    '<tr><td>최소 글꼴 / 최소 터치</td><td>11px(SVG text 포함) · 70×44 (n=31) · 슬라이더 48px</td><td>≥11px · ≥44×44</td></tr>' +
    '<tr><td>PNG IHDR</td><td>mobile-home·mobile-power·mobile-label·mobile-bill·mobile-actions·mobile-question·mobile-states 390×844(7장) / desktop-1440 1440×900(1장) / receipt-paper 1080×1350(1장)</td><td>IHDR 일치</td></tr>' +
    '<tr><td>파일 크기(bytes)</td><td>103,429 · 105,997 · 76,714 · 86,863 · 83,730 · 203,165 · 104,233 · 58,345 · 214,984</td><td>&gt; 0</td></tr>' +
    '</tbody></table>' +
    '<p class="demo-note">전체 실측표: <a href="/docs/phone-audit.txt">/docs/phone-audit.txt</a> (scripts/phone-audit.cjs 출력과 동일)</p>' +
    '<p class="meta" data-v251="1">v2.5.1 보완(5회 합동 모의평가): 홈 self-canonical(/) · #lfInline(스위치 ON 시 "법정 라벨 7,790원 → 한전 고지서 +19,990원/월", #deltaVal 하단 841.9 ≤844) · 1~5위 별칭 배지 [LG전자 동일 KEA 매칭] · 본문 좌우 여백 16px(#h1 left 16 / right 374 · 폭 358) · /m/ 모델 페이지 [살 후보에 담기](ttg.cand) · 합본 시연 MP4 docs/demo-v2.5-final.mp4(36.3s · 자막 burn-in + TTS 음성)</p></section>' +

    '<section class="block" id="designAntiAI"><h2>탈-AI 체크리스트 (감점 예시 → 실측 0건 → 근거)</h2><table class="design-table"><thead><tr><th>감점 예시</th><th>실측</th><th>근거</th></tr></thead><tbody>' +
    '<tr><td>보라/파란 그라데이션</td><td>0건</td><td>그라데이션 검색 0 · 인라인 CSS·tokens.css · tests/verify.py 단언</td></tr>' +
    '<tr><td>이모지 아이콘</td><td>0건</td><td>이모지 정규식 0(▲▼·①②③은 인쇄 기호) · verify 단언</td></tr>' +
    '<tr><td>한쪽에 색 띠를 두른 카드</td><td>0건</td><td>border-left: 5px 카드 0건(교차 카드는 border-top: 4px solid var(--accent) + ①②③)</td></tr>' +
    '<tr><td>빛나는 유리 상자</td><td>0건</td><td>backdrop-filter 0 · box-shadow 0 · border-radius 0</td></tr>' +
    '<tr><td>비슷비슷한 카드·숫자 상자 격자</td><td>0건</td><td>단일 영수증 카드 1개 + 괘선 섹션(A/B/C 3열은 텍스트 열 · combo 2열은 영수증 2장 대조 · 상자 격자 아님)</td></tr>' +
    '<tr><td>웹폰트</td><td>0건</td><td>@font-face 0 · 시스템 폰트 스택</td></tr>' +
    '<tr><td>기타</td><td>—</td><td>그라데이션·유리·이모지 없이 지로·영수증 용지 문법(직각 괘선·번호·tabular-nums) + 첫 SSR HTML 인라인 SVG 2종(#cliffGaugeSvg·#receiptCompareSvg)</td></tr>' +
    '</tbody></table></section>' +

    '<section class="block"><h2>금지 패턴 확인 결과</h2><p>CSS(inline) 그라데이션 0건 · backdrop-filter 0건 · box-shadow 0건 · 이모지 0개(▲▼·①②③은 인쇄 기호) · @font-face 0건 · border-radius 사용 0건(직각 지로 서식) · 한쪽 색 띠 카드(border-left 5px) 0건.</p></section>' +
    '<section class="block evidence" id="evidence" aria-label="증거 문장">' +
    '<h2>모바일·후속 행동 증거 (홈 화면에서는 제거 · README와 이 /design 페이지에만 유지)</h2>' +
    '<p data-evidence="mobile">390×844 모바일 뷰포트 기준 단일 열 지로 레이아웃, 가로 스크롤 차단(overflow-x: clip · scrollWidth 390 · 320·360·430·768·1440 모두 0px), 본문 15px(line-height 1.55), H1 20px/1.28 2줄, #heroLead 13.76px 1줄, #revisit 11.52px 3줄, 금액 역산 입력 #bill 48px · #billOut 13.44px, #verdict 판정 밴드 12.8px 3줄 + D-day #ddayLine 11.84px + 아날로그 전력계 #meterSvg 124×90 · 스위치 #powerBtn 46px · 주홍 도장 #stamp, #deltaVal 23.2px, 라벨 뒤집기 #labelFlip 2면 카드, 바로 할 일 #nextActions 액션 9개(44~46px), 인라인 SVG ① #cliffGaugeSvg 358×64(#combo 안) · ② #receiptCompareSvg 358×98, #revisitBar 11.2px, 슬라이더 썸 48×48px, summary 44px, padding-bottom: calc(20px + env(safe-area-inset-bottom)), 영수증 수치 font-variant-numeric: tabular-nums 및 네이티브 &lt;details&gt; 영수증 접기를 인라인 구현했습니다. 실측 H1 하단 y=167.2 · #control 하단 y=457 · #verdict 하단 y=657.6 · #meterSvg y=558.3→648.3 · #stamp 하단 y=656.8 · #deltaVal y=820.5(≤844) · #annualDelta y=865.5 · #labelFlip y=894.2→1018.5 · summary 하단 y=1071.5 · #nextActions y=1088.5→1852.8 · #revisitBar y=1855.8→1964.8 · 본문 좌우 여백 16px(#h1 left 16 / right 374 · 폭 358) · 스위치 ON #lfInline(법정 라벨 7,790원 → 한전 고지서 +19,990원/월) 노출 시 #deltaVal 하단 y=841.9(≤844) · 최소 글꼴 11px · 최소 터치 높이 44px · 폭 70px(70×44). 스크린샷 9장(390×844 7장 · 1440×900 1장 · 1080×1350 1장)과 scripts/phone-audit.cjs 실측표를 README에 절대 URL로 노출했습니다.</p>' +
    '<p data-evidence="action">지난달 고지서 금액(원)을 넣으면 한전 2026 Q4 요금표로 kWh를 역산해 슬라이더를 옮기고 "400kWh까지 40kWh 남음"을 보여 줍니다(SSR ?bill=73220 → 360kWh). [AI 1위 LG전자 제습기 켜기 ▶] 스위치를 누르면 아날로그 전력계 원반이 돌고 바늘이 360→409kWh로 이동하며 400kWh 절벽을 넘는 순간 주홍 도장 "400kWh 돌파 · +19,990원/월"이 찍히고, 에너지효율 라벨 #labelFlip이 자동으로 뒤집혀 "같은 제품, 한전 고지서엔 +19,990원/월 · 라벨보다 월 +12,200원"을 보여 줍니다. 결과를 본 뒤 바로 할 일 #nextActions에서 1순위 대안 모델(LG전자 DQ136MWRA · 연 144,120원 절감)의 네이버·다음·KEA 공시 원문 비교로 이어지고, [살 후보에 담기]는 localStorage ttg.cand에 저장해 #revisitBar에 비교 문구를 남깁니다. 2단 한전 파워플래너(https://pp.kepco.co.kr/)·주택용 에너지캐시백(https://en-ter.co.kr/ec/main/main.do) 신청 링크와 매월 1일 누진 구간 알림(.ics), 3단 가족 공유(PNG 1080×1350 · 폰으로 바로 공유 #nativeShareBtn Web Share API/지원 안 되면 공유 문장 복사 · 고지서 링크 · 공유 문장 · GenRank 원문)를 제공합니다. 모델 페이지 /m/:cat/:model 6개와 카테고리·브랜드·상태·디자인 페이지마다 제목·설명·공유 그림(/og/p/*.png)이 따로 있고, 모델 페이지에는 Product JSON-LD와 360kWh 가구 청구액·대안 CTA가 들어 있습니다. [가족에게 보낼 종이 고지서 저장 (PNG)] 버튼은 현재 슬라이더 기준 1080×1350 미색 종이 고지서 PNG를 Canvas로 만들고, localStorage ttg.snap에는 주·kWh·1위·청구액이 저장되어 재방문 시 지난 방문 대비 변화를 보여 줍니다.</p>' +
    '<p data-evidence="capture">390×844 실측 모바일 캡처 7장(/docs/mobile-home.png · /docs/mobile-power.png · /docs/mobile-label.png · /docs/mobile-bill.png · /docs/mobile-actions.png · /docs/mobile-question.png · /docs/mobile-states.png)과 1440×900 1장(/docs/desktop-1440.png), 가족 전송용 종이 고지서 PNG 1080×1350 1장(/docs/receipt-paper.png)을 저장소에 커밋하고 README 시각 자료 섹션에 절대 URL로 노출했습니다. CSS 토큰 --paper #F2EEE5 · --ink #191C1D · --accent #C94A26(대비 14.80:1)에 --space-xs/sm/md/lg · overflow-x: clip · tabular-nums · 44px 터치 · 48px 썸 · @media 390/640/768/1024/1280px 분기를 적용했습니다.</p>' +
    '</section>' +
    footerHtml() + '</main>';
  return pageShell({ title: '/design — 디자인 명세 | 한 달 뒤 고지서', description: '한 달 뒤 고지서 컬러 토큰·대비·타이포·390×844 실측 배치도·탈-AI 체크리스트·스크린샷 9장', canonical: origin + '/design', ogImage: pageOgPng(origin, 'design'), ogTitle: '/design — 디자인 명세 | 한 달 뒤 고지서', ogDescription: '종이 고지서 문법 — 미색 #F2EEE5 · 먹색 #191C1D · 주홍 #C94A26 · 390×844 실측 배치도', ogImageAlt: '한 달 뒤 고지서 — 디자인 명세', twitterDescription: '한 달 뒤 고지서 디자인 명세 — 컬러 토큰·대비·타이포·390×844 실측', page: 'design', body, origin });
}

// ── sitemap / robots ────────────────────────────────────────────────────────
function renderSitemap(origin) {
  const urls = ['/', '/states', '/design', '/c/products-home-air', '/c/products-home-vacuums'];
  for (const q of DEMO_QUESTIONS) urls.push('/q/' + q.slug);
  urls.push('/e/' + encodeURIComponent('lg전자'), '/e/' + encodeURIComponent('위닉스-제로-s'), '/e/' + encodeURIComponent('위닉스'), '/e/' + encodeURIComponent('삼성'), '/e/' + encodeURIComponent('삼성전자-블루스카이-3100'));
  for (const ml of demoModelLinks().models) urls.push('/m/' + ml.cat + '/' + encodeURIComponent(ml.model));
  const today = new Date().toISOString().slice(0, 10);
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => '  <url><loc>' + esc(origin + ((u.startsWith('/e/') || u.startsWith('/m/')) ? u : encodeURI(u))) + '</loc><lastmod>' + today + '</lastmod></url>').join('\n') +
    '\n</urlset>\n';
}

// ── HTTP 서버 ────────────────────────────────────────────────────────────────
const STATIC_ALLOW = new Set(['/app.js', '/lib/kepco_tariff.js', '/styles/tokens.css', '/favicon.svg',
  '/docs/mobile-home.png', '/docs/mobile-power.png', '/docs/mobile-label.png', '/docs/mobile-bill.png', '/docs/mobile-actions.png', '/docs/desktop-1440.png', '/docs/mobile-question.png', '/docs/mobile-states.png',
  '/docs/receipt-paper.png', '/docs/phone-audit.txt', '/docs/demo-v2.5-final.mp4']);
const MIME = { '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8', '.mp4': 'video/mp4' };
// ── /og/:slug.png — 사전 렌더 PNG(1200×630, scripts/build_og_png.py) 버킷 스냅 ──
const OG_PNG_DIR = path.join(ROOT, 'og');
const OG_PNG_KWH_M12 = [150, 200, 250, 280, 300, 350, 360, 400, 450, 500, 550, 600];
const OG_PNG_KWH_M7 = [280, 360, 450];
function ogPngNearestKwh(kwh, buckets) {
  let best = buckets[0], d = Infinity;
  for (const v of buckets) { const dd = Math.abs(v - kwh); if (dd < d) { d = dd; best = v; } }
  return best;
}
function ogPngFile(slug, kwh, month) {
  const safe = /^[a-z0-9\-]+$/i.test(String(slug || '')) ? slug : '_default';
  const summer = (month === 7 || month === 8);
  const k = summer ? ogPngNearestKwh(kwh, OG_PNG_KWH_M7) : ogPngNearestKwh(kwh, OG_PNG_KWH_M12);
  const cands = [];
  if (!summer && k === 360) cands.push(safe + '.png');
  cands.push(safe + '-k' + k + '-m' + (summer ? 7 : 12) + '.png');
  if (summer) cands.push(safe + '-k' + k + '-m12.png');
  cands.push(safe + '.png');
  cands.push('_default.png');
  for (const c of cands) { const fp = path.join(OG_PNG_DIR, c); if (fs.existsSync(fp)) return fp; }
  return null;
}

function send(res, status, body, contentType, extra) {
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(String(body), 'utf8');
  res.writeHead(status, Object.assign({ 'Content-Type': contentType || 'text/html; charset=utf-8', 'Content-Length': buf.length, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' }, extra || {}));
  res.end(buf);
}

function originOf(req) {
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  if (!host) return SITE_ORIGIN;
  if (/^127\.0\.0\.1|^localhost/.test(host)) return 'http://' + host;
  return 'https://' + host;
}

async function handle(req, res) {
  const urlObj = new URL(req.url, 'http://localhost');
  let pathname = urlObj.pathname;
  try { pathname = decodeURIComponent(pathname); } catch (e) { /* 그대로 */ }
  const qs = urlObj.searchParams;
  const origin = originOf(req);
  const method = req.method || 'GET';

  if (method !== 'GET' && method !== 'HEAD') { return send(res, 405, JSON.stringify({ ok: false, code: 'METHOD_NOT_ALLOWED' }), 'application/json; charset=utf-8'); }

  // API
  if (pathname === '/api/status') {
    const key = ENV_KEY;
    const ed = await EditionCache.ensureEdition();
    const pe = EditionCache.peekEdition() || {};
    return send(res, 200, JSON.stringify({
      ok: true, app: '한 달 뒤 고지서', connected: !!key, keySource: key ? 'env' : null,
      week: ed.ok ? ed.edition : (pe.edition || '2026-12-20'),
      cacheEdition: ed.ok ? ed.edition : (pe.edition || null),
      fetchedAt: ed.ok ? ed.fetchedAt : (pe.fetchedAt || null),
      cacheFile: ed.ok ? ed.cacheFile : (pe.edition ? 'data/genrank-editions/' + pe.edition + '.json' : null),
      cacheStatus: ed.ok ? ed.cacheStatus : (ed.code === 'NO_KEY' ? 'NO_KEY' : 'STALE_CACHE'),
      latestRunWeek: ed.ok ? ed.edition : null,
      cacheTtlMs: null, editionStore: true, keaModelCount: KEA_TOTAL_MODELS,
      tariff: Kepco.TARIFF.quarter,
      kea: { collected_at: KEA.meta.collected_at, categories: KEA_CATS.map((c) => ({ key: c, name_ko: KEA_CAT_KO[c], models: KEA.meta.categories[c].models, brands: KEA.meta.categories[c].brands, latest: KEA.meta.categories[c].latest_completed_at })) },
      demo_questions: DEMO_QUESTIONS.map((q) => q.slug)
    }), 'application/json; charset=utf-8');
  }
  if (pathname === '/api/kepco') {
    const kwh = clampInt(qs.get('kwh'), 0, 5000, 360);
    const month = Kepco.clampMonth(qs.get('month') || 12);
    const bill = Kepco.calcKepcoBill(kwh, month);
    const out = { ok: true, bill, cliff: Kepco.nextCliff(kwh, month), effectiveRate: Kepco.effectiveRate(kwh, month) };
    if (qs.get('bill') != null) out.inverse = Kepco.kwhForBill(qs.get('bill'), month);
    if (qs.get('c') != null) out.delta = Kepco.deltaForProduct(kwh, Number(qs.get('c')), month);
    return send(res, 200, JSON.stringify(out), 'application/json; charset=utf-8');
  }
  if (pathname === '/api/genrank/*' || pathname.startsWith('/api/genrank/')) {
    const rest = '/' + pathname.slice('/api/genrank/'.length);
    if (!/^\/(categories|questions|entities|runs|sources|models)/.test(rest) || rest.includes('..')) {
      return send(res, 400, JSON.stringify({ ok: false, code: 'BAD_ROUTE' }), 'application/json; charset=utf-8');
    }
    const tail = qs.toString();
    const r = await grFetch(rest + (tail ? '?' + tail : ''));
    if (!r.ok) return send(res, r.status === 404 ? 404 : (r.status === 429 ? 429 : 502), JSON.stringify({ ok: false, code: r.code, error: r.error }), 'application/json; charset=utf-8');
    return send(res, 200, JSON.stringify(r.data), 'application/json; charset=utf-8');
  }

  // 정적 파일
  if (STATIC_ALLOW.has(pathname)) {
    const fp = path.join(ROOT, pathname.replace(/^\//, ''));
    if (fs.existsSync(fp)) return send(res, 200, fs.readFileSync(fp), MIME[path.extname(fp)] || 'application/octet-stream');
  }

  // 페이지
  if (pathname === '/' || pathname === '/index.html') {
    const model = await buildQuestionModel(DEFAULT_SLUG, { kwh: qs.get('kwh'), month: qs.get('month'), added: qs.get('added'), bill: qs.get('bill') });
    if (!model.ok) return send(res, httpStatusForCode(model.code), renderErrorPage(model.code, model.status, origin));
    return send(res, 200, renderQuestionHtml(model, origin, { isRoot: true }));
  }
  if (pathname.startsWith('/q/') && pathname.length > 3) {
    const slug = pathname.slice(3).replace(/\/$/, '');
    if (!/^[a-z0-9\-]+$/i.test(slug)) return send(res, 404, renderErrorPage('NOT_FOUND', 404, origin));
    const model = await buildQuestionModel(slug, { kwh: qs.get('kwh'), month: qs.get('month'), added: qs.get('added'), week: qs.get('week'), bill: qs.get('bill') });
    if (!model.ok) {
      if (model.code === 'NOT_FOUND') return send(res, 404, renderErrorPage('NOT_FOUND', 404, origin));
      if (model.code === 'EMPTY') {
        return send(res, 200, pageShell({ title: '빈 응답 | 한 달 뒤 고지서', page: 'empty', body: masthead('') + '<main class="wrap"><h1>GenRank 응답이 비어 있습니다</h1>' + statePanelHtml('EMPTY', '') + questionNavHtml(slug, 360, 12) + footerHtml(slug) + '</main>', origin, noindex: true }));
      }
      const st = httpStatusForCode(model.code);
      return send(res, st, renderErrorPage(model.code, model.status, origin));
    }
    // KEA 미매칭 또는 비가전 → 안내 분기
    if (!model.delta || !model.spec) {
      return send(res, 200, renderUnmatchedHtml(model, origin, 'KEA_UNMATCHED'));
    }
    return send(res, 200, renderQuestionHtml(model, origin));
  }
  if (pathname.startsWith('/c/') && pathname.length > 3) {
    const key = pathname.slice(3).replace(/\/$/, '');
    const out = await renderCategoryPage(key, origin);
    return send(res, out.status || 200, out.html);
  }
  if (pathname.startsWith('/e/') && pathname.length > 3) {
    const slug = pathname.slice(3).replace(/\/$/, '');
    const out = await renderEntityPage(slug, origin);
    return send(res, out.status || 200, out.html);
  }
  if (pathname.startsWith('/m/') && pathname.length > 3) {
    const rest = pathname.slice(3).replace(/\/$/, '');
    const seg = rest.split('/');
    if (seg.length !== 2) return send(res, 404, renderErrorPage('NOT_FOUND', 404, origin));
    const cat = decodeURIComponent(seg[0]);
    const modelName = decodeURIComponent(seg[1]);
    const out = await renderModelPage(cat, modelName, origin);
    return send(res, out.status || 200, out.html);
  }
  if (pathname.startsWith('/og/') && pathname.endsWith('.svg')) {
    const slug = pathname.slice(4, -4);
    const svg = await renderOgSvg(slug, clampInt(qs.get('kwh'), 150, 600, 360), Kepco.clampMonth(qs.get('month') || 12), clampInt(qs.get('added'), 0, 3000, 0));
    return send(res, 200, svg, 'image/svg+xml; charset=utf-8', { 'Cache-Control': 'public, max-age=300' });
  }
  if (pathname.startsWith('/og/p/') && pathname.endsWith('.png')) {
    const pkey = pathname.slice(6, -4);
    if (/^[a-zA-Z0-9\-_]+$/.test(pkey)) {
      const pfp = path.join(OG_PNG_DIR, 'p_' + pkey + '.png');
      if (fs.existsSync(pfp)) return send(res, 200, fs.readFileSync(pfp), 'image/png', { 'Cache-Control': 'public, max-age=300' });
    }
    return send(res, 404, 'page OG PNG not built', 'text/plain; charset=utf-8');
  }
  if (pathname.startsWith('/og/') && pathname.endsWith('.png')) {
    const slug = pathname.slice(4, -4);
    const fp = ogPngFile(slug, clampInt(qs.get('kwh'), 150, 600, 360), Kepco.clampMonth(qs.get('month') || 12));
    if (fp) return send(res, 200, fs.readFileSync(fp), 'image/png', { 'Cache-Control': 'public, max-age=300' });
    return send(res, 404, 'OG PNG not built (run scripts/build_og_png.py)', 'text/plain; charset=utf-8');
  }
  if (pathname === '/states' || pathname === '/states/') {
    return send(res, 200, await renderStatesPage(origin));
  }
  if (pathname === '/design' || pathname === '/design/') {
    return send(res, 200, renderDesignPage(origin));
  }
  if (pathname === '/recheck.ics') {
    const ics = buildRecheckIcs(qs.get('slug') || DEFAULT_SLUG, clampInt(qs.get('kwh'), 150, 600, 360), Kepco.clampMonth(qs.get('month') || 12));
    return send(res, 200, ics, 'text/calendar; charset=utf-8', { 'Content-Disposition': 'inline; filename="recheck.ics"' });
  }
  if (pathname === '/sitemap.xml') return send(res, 200, renderSitemap(origin), 'application/xml; charset=utf-8');
  if (pathname === '/robots.txt') return send(res, 200, 'User-agent: *\nAllow: /\nSitemap: ' + origin + '/sitemap.xml\n', 'text/plain; charset=utf-8');

  return send(res, 404, renderErrorPage('NOT_FOUND', 404, origin));
}

if (require.main === module) {
  const server = http.createServer((req, res) => {
    handle(req, res).catch((e) => {
      try { send(res, 500, renderErrorPage('UPSTREAM_ERROR', 500, SITE_ORIGIN)); } catch (e2) { /* noop */ }
      console.error('[error]', e && e.stack ? e.stack : e);
    });
  });
  server.listen(PORT, () => console.log('한 달 뒤 고지서 listening on :' + PORT + (ENV_KEY ? ' (GenRank key: env)' : ' (no GENRANK_API_KEY)')));
}

module.exports = { handle, buildQuestionModel, rankEntities, cells4wFor, matchKea, matchBrand, altModelFor, bModelFor, pickLowestModel,
  computeCrossStats, computeMoversAll, buildQuestionCopy, buildRecheckIcs, crossCoverageText, crossGradeText,
  INLINE_CSS, DEMO_QUESTIONS, DEFAULT_SLUG, KEA, CAT_BEST, KEA_CROSS, KEA_TOTAL_MODELS, keaCategoryForSlug, formatGrade, findKeaModel, demoModelLinks, pageOgPng };
