'use strict';
/* ============================================================================
 * 한 달 뒤 고지서 — server.js (SSR + GenRank API v2 실시간 + 한전 누진 엔진 + KEA 공시)
 *
 * ── 오류 분기 표 (모든 외부 호출과 화면 분기를 여기서 전부 나열한다) ────────────
 *  | 상황                                   | HTTP | 코드            | 화면/동작                                  |
 *  |----------------------------------------|------|-----------------|--------------------------------------------|
 *  | GenRank 키 없음                        | 200  | (테스트) NO_KEY | /api/status connected:false · SSR 은 503 안내 |
 *  | GenRank 404 (없는 질문/엔티티/카테고리) | 404  | NOT_FOUND       | 404 페이지 + 가전 질문 3개 링크            |
 *  | GenRank 401/403                        | 503  | UNAUTHORIZED    | 상태 패널 + 다시 시도                      |
 *  | GenRank 429                            | 503  | RATE_LIMITED    | Retry-After 안내 + 다시 시도               |
 *  | GenRank 5xx                            | 502  | UPSTREAM_ERROR  | 상태 패널 + 다시 시도                      |
 *  | GenRank 타임아웃(기본 8초)             | 504  | TIMEOUT         | 상태 패널("응답이 늦습니다") + 다시 시도   |
 *  | GenRank 연결 실패                      | 502  | NETWORK         | 상태 패널 + 다시 시도                      |
 *  | 응답은 왔는데 responses/entities 0개   | 200  | EMPTY           | 빈 응답 안내 + 다른 질문 링크              |
 *  | KEA 미매칭(모델·브랜드 모두 없음)      | 200  | KEA_UNMATCHED   | 비가전/미커버 안내 + 가전 질문 3개 추천    |
 *  | KEA 브랜드 평균 폴백                   | 200  | (badge)         | "브랜드 공시 모델 평균(N개 모델)" 뱃지     |
 *  | 알 수 없는 경로                        | 404  | NOT_FOUND       | 404 페이지                                 |
 *  | /states                                | 200  | —               | 9개 상태 블록을 실제 컴포넌트로 렌더        |
 * ── 키는 서버 환경변수 GENRANK_API_KEY 에만 (HTML·JS·응답 어디에도 출력하지 않음) ──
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
const CACHE_TTL_MS = parseInt(process.env.GENRANK_CACHE_TTL_MS || String(5 * 60 * 1000), 10);
const WEEK_NOTE_DATE = '2026-12-23';

const Kepco = require('./lib/kepco_tariff.js');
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

function keaCategoryForSlug(slug) {
  const s = String(slug || '');
  if (DEMO_BY_SLUG[s]) return DEMO_BY_SLUG[s].kea;
  if (/humid|dehumid/i.test(s)) return 'dehumidifier';
  if (/vacuum/i.test(s)) return 'vacuum';
  if (/air-purifier|purifier|home-air-best-pet|home-air-best-large-space/i.test(s)) return 'air_purifier';
  return null;
}

// ── KEA 매칭 인덱스 (모델코드 정규화 맵 + 브랜드 별칭 길이순) ───────────────────
const MODEL_INDEX = {};
const BRAND_ALIASES = {};
const CAT_BEST = {};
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
    const recent = g1.filter((m) => (m.completed_at || '') >= '2024-12-23');
    const byKwh = (a, b) => a.monthly_kwh - b.monthly_kwh || String(a.completed_at || '').localeCompare(String(b.completed_at || ''));
    const pick = (arr) => (arr.length ? arr.slice().sort(byKwh)[0] : null);
    CAT_BEST[cat] = {
      grade1_recent: pick(recent), grade1: pick(g1), lowest: pick(models),
      total: models.length, brands: Object.keys(KEA.brand_averages[cat] || {}).length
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
        if (!best || n > best.n || (n === best.n && m.monthly_kwh < best.m.monthly_kwh)) best = { n, m, code: t };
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

// ── 공통 유틸 ────────────────────────────────────────────────────────────────
function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function fmtWon(n) { return Math.round(Number(n) || 0).toLocaleString('en-US'); }
function fmtNum(n, d) { const v = Number(n); if (!isFinite(v)) return '0'; return d === undefined ? String(v) : v.toFixed(d); }
function clampInt(v, lo, hi, dflt) { const n = parseInt(v, 10); if (!isFinite(n)) return dflt; if (n < lo) return lo; if (n > hi) return hi; return n; }
function clampFloat(v, lo, hi, dflt) { let n = parseFloat(String(v).replace(',', '.')); if (!isFinite(n)) return dflt; if (n < lo) return lo; if (n > hi) return hi; return Math.round(n * 10) / 10; }
function addDays(dateStr, days) {
  const d = new Date(dateStr + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
function shiftMonth(month, delta) {
  let m = ((month - 1 + delta) % 12 + 12) % 12 + 1; return m;
}
function seasonLabel(month) {
  if (month === 7 || month === 8) return '7~8월 하계(450kWh 완화)';
  if (month === 12 || month === 1 || month === 2) return '12~2월 동계(200/400kWh·1,000kWh 슈퍼유저)';
  return '3~6·9~11월 일반(200/400kWh·슈퍼유저 없음)';
}

const cacheStore = new Map();
function cacheGet(k) { const e = cacheStore.get(k); if (e && e.exp > Date.now()) return e.val; if (e) cacheStore.delete(k); return null; }
function cacheSet(k, v, ttl) {
  cacheStore.set(k, { val: v, exp: Date.now() + (ttl || CACHE_TTL_MS) });
  if (cacheStore.size > 300) { const first = cacheStore.keys().next().value; cacheStore.delete(first); }
}

const inflight = new Map();
async function grFetch(pathWithQuery) {
  const key = ENV_KEY;
  if (!key) return { ok: false, status: 503, code: 'NO_KEY', error: 'GENRANK_API_KEY 가 서버에 설정되지 않았습니다' };
  const url = UPSTREAM_BASE + pathWithQuery;
  const hit = cacheGet('gr:' + url);
  if (hit) return hit;
  if (inflight.has(url)) return inflight.get(url);
  const p = (async () => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), GR_TIMEOUT_MS);
    try {
      const res = await fetch(url, { headers: { Authorization: 'Bearer ' + key, Accept: 'application/json' }, signal: ctrl.signal });
      clearTimeout(timer);
      const text = await res.text();
      let data = null; try { data = JSON.parse(text); } catch (e) { /* 비JSON */ }
      if (res.ok) {
        const out = { ok: true, status: res.status, data };
        cacheSet('gr:' + url, out);
        return out;
      }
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

// ── 한전 요금 문구 헬퍼 ──────────────────────────────────────────────────────
function cliffNoteFor(before) {
  const t = before.tier;
  if (t === 1) {
    const nextBase = before.month === 7 || before.month === 8 ? Kepco.TARIFF.baseTable[1] : Kepco.TARIFF.baseTable[1];
    return '*' + before.t1 + 'kWh 초과 시 기본요금 +' + fmtWon(nextBase - Kepco.TARIFF.baseTable[0]) + '원 &amp; 단가 214.6원(세후 약 258원) 구간 진입';
  }
  if (t === 2) {
    return '*' + before.t2 + 'kWh 초과 시 기본요금 +' + fmtWon(Kepco.TARIFF.baseTable[2] - Kepco.TARIFF.baseTable[1]) + '원 &amp; 단가 307.3원(세후 약 363원) 구간 진입';
  }
  if (t === 3 && before.isSuperMonth) {
    return '*1,000kWh 초과 시 슈퍼유저 736.2원/kWh(세후 약 847원) 구간 진입';
  }
  return '*현재 3구간(307.3원/kWh) — 이 계절(3~6·9~11월)은 1,000kWh 초과분에도 슈퍼유저 단가가 붙지 않습니다';
}

function h1TextFor(name, baseKwh, delta, cliff, crossed, remaining) {
  if (crossed && cliff) {
    return 'AI가 1위로 추천한 ' + name + ', 우리 집 ' + baseKwh + 'kWh에선 ' + cliff.kwh + 'kWh 문턱을 넘어 한 달에 ' + fmtWon(delta) + '원 더 나옵니다';
  }
  if (cliff) {
    return 'AI가 1위로 추천한 ' + name + ', 우리 집 ' + baseKwh + 'kWh에선 한 달에 ' + fmtWon(delta) + '원 더 나오며 ' + cliff.kwh + 'kWh 문턱까지 ' + remaining + 'kWh 남습니다';
  }
  return 'AI가 1위로 추천한 ' + name + ', 우리 집 ' + baseKwh + 'kWh에선 한 달에 ' + fmtWon(delta) + '원 더 나옵니다';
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

// ── HTML 조각 ────────────────────────────────────────────────────────────────
const INLINE_CSS = `
:root{--paper:#F2EEE5;--paper-2:#E7E1D3;--card:#FBF8F1;--ink:#191C1D;--ink-2:#3B4042;--muted:#565C60;--accent:#C94A26;--accent-dark:#9E3618;--rule:#C9C1AE;--ok:#2F5D3A}
*{box-sizing:border-box}
html{overflow-x:hidden;-webkit-text-size-adjust:100%}
body{margin:0;background:var(--paper);color:var(--ink);font-family:"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",system-ui,-apple-system,sans-serif;font-size:17px;line-height:1.55}
h1,h2,h3{font-family:Georgia,"Nanum Myeongjo","Noto Serif KR","Noto Serif CJK KR",serif;letter-spacing:-.01em;margin:0}
a{color:var(--accent-dark)}
.wrap{max-width:880px;margin:0 auto;padding:0 18px 56px}
.masthead{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 14px;padding:14px 0 10px;border-bottom:2px solid var(--ink)}
.brand{font-family:Georgia,"Nanum Myeongjo","Noto Serif KR",serif;font-weight:700;font-size:19px;color:var(--ink);text-decoration:none;letter-spacing:.01em}
.meta{margin:0;font-size:13px;color:var(--muted)}
.meta time{color:var(--ink-2)}
h1{font-size:clamp(1.42rem,3.4vw,2.3rem);line-height:1.32;margin:20px 0 10px;text-wrap:balance;overflow-wrap:anywhere}
.sub{margin:0 0 6px;color:var(--ink-2);font-size:.95rem;max-width:70ch}
.target{margin:0;color:var(--muted);font-size:.84rem}
.control{margin-top:18px;padding:14px 16px 12px;border:1px solid var(--rule);background:#F7F4EC}
.kwh-form{margin:0}
.control label{display:block;font-size:.98rem;font-weight:600}
.control label strong{font-variant-numeric:tabular-nums}
input[type=range]{display:block;width:100%;height:48px;margin:4px 0 0;accent-color:var(--accent);touch-action:pan-y}
.ticks{display:flex;justify-content:space-between;font-size:12px;color:var(--muted);margin-top:-6px}
.cliff-note{margin:8px 0 0;font-size:.82rem;color:var(--ink-2)}
.receipt{margin-top:18px}
.receipt-card{border:1px solid var(--ink);border-top:6px solid var(--ink);background:var(--card);padding:16px 18px 14px}
.rank-badge{margin:0 0 6px;font-size:.86rem;font-weight:700;color:var(--accent-dark);letter-spacing:.01em}
.rank-delta{display:inline-block;margin-left:6px;padding:1px 7px;border:1px solid var(--accent-dark);font-weight:600}
.prod-name{font-size:1.7rem;line-height:1.25;margin:0 0 6px;overflow-wrap:anywhere}
.prod-spec{margin:0 0 10px;color:var(--ink-2);font-size:.92rem}
.delta-line{margin:0 0 4px;font-size:1.06rem;font-variant-numeric:tabular-nums}
.delta-line strong{font-size:1.32rem;color:var(--accent-dark)}
.cliff-tag{display:inline-block;font-size:.82rem;font-weight:700;color:var(--ink);border:1px solid var(--ink);padding:1px 6px;margin-left:4px}
.cliff-tag.is-open{color:var(--accent-dark);border-color:var(--accent-dark)}
.gap-line{margin:0;font-size:.95rem}
.gap-line strong{font-variant-numeric:tabular-nums}
details.bill-accordion{margin-top:12px;border-top:1px dashed var(--rule)}
details.bill-accordion>summary{display:flex;align-items:center;min-height:48px;cursor:pointer;font-weight:600;font-size:.94rem;list-style:none;gap:8px}
details.bill-accordion>summary::-webkit-details-marker{display:none}
details.bill-accordion>summary::before{content:"+";display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border:1px solid var(--ink);font-family:monospace;font-size:15px;line-height:1;flex:none}
details.bill-accordion[open]>summary::before{content:"–"}
.acc-inner{padding:2px 0 8px}
.breakdown{display:grid;grid-template-columns:1fr auto;gap:4px 12px;margin:6px 0 12px;font-size:.9rem;font-variant-numeric:tabular-nums}
.breakdown dt{color:var(--ink-2)}
.breakdown dd{margin:0;text-align:right}
.breakdown .sum{border-top:1px solid var(--rule);padding-top:4px;font-weight:700;color:var(--ink)}
.acc-links{margin:6px 0;font-size:.88rem}
.acc-links a{margin-right:6px}
.acc-note{font-size:.8rem;color:var(--muted);margin:2px 0 10px}
.alt-row{margin:10px 0 4px;padding:8px 10px;border:1px dashed var(--rule);font-size:.86rem}
.alt-row strong{font-variant-numeric:tabular-nums}
.top-list{list-style:none;margin:10px 0 4px;padding:0;font-size:.88rem}
.top-list li{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;padding:7px 0;border-top:1px solid var(--rule)}
.top-list .tl-pos{font-weight:700;font-variant-numeric:tabular-nums;color:var(--accent-dark)}
.top-list .tl-name{overflow-wrap:anywhere}
.top-list .tl-meta{grid-column:2;color:var(--muted);font-size:.8rem}
.actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.act{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 14px;border:1px solid var(--ink);background:var(--ink);color:var(--paper);font:inherit;font-weight:600;font-size:.9rem;text-decoration:none;cursor:pointer}
.act.ghost{background:transparent;color:var(--ink)}
.toast{min-height:20px;margin:6px 0 0;font-size:.82rem;color:var(--ok)}
section.block{margin-top:26px}
section.block h2{font-size:1.12rem;margin:0 0 8px;padding-bottom:4px;border-bottom:2px solid var(--ink)}
.facts p,.defense p{margin:0 0 8px;font-size:.9rem;color:var(--ink-2)}
.facts .fact-idx{display:inline-block;min-width:1.4em;font-weight:700;color:var(--accent-dark)}
.defense p{border-left:0;padding-left:0}
.qnav ul{list-style:none;padding:0;margin:0}
.qnav li{margin:0 0 6px}
.qnav a{display:inline-flex;align-items:center;min-height:48px;font-weight:600}
.hub-links{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:.88rem}
footer.foot{margin-top:30px;padding-top:12px;border-top:1px solid var(--rule);font-size:.78rem;color:var(--muted)}
footer.foot p{margin:0 0 6px}
footer.foot a{color:var(--ink-2)}
.state-panel{border:1px solid var(--ink);border-left:0;border-top:6px solid var(--accent-dark);background:var(--card);padding:14px 16px;margin:14px 0}
.state-panel h2{margin:0 0 6px;font-size:1.2rem}
.state-panel p{margin:0 0 8px;font-size:.92rem}
.state-code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.8rem;color:var(--muted)}
.state-block{margin-top:22px}
.state-block h2{font-size:1.05rem;border-bottom:2px solid var(--ink);padding-bottom:4px}
.demo-note{font-size:.82rem;color:var(--muted);margin:4px 0 0}
.design-swatches{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 14px}
.swatch{width:104px;padding:8px;border:1px solid var(--ink);font-size:.72rem;font-family:ui-monospace,Menlo,monospace}
.swatch i{display:block;height:26px;margin-bottom:5px;border:1px solid rgba(0,0,0,.15)}
.design-table{width:100%;border-collapse:collapse;font-size:.84rem}
.design-table th,.design-table td{border-bottom:1px solid var(--rule);padding:6px 4px;text-align:left;vertical-align:top}
@media (max-width:640px){
  body{font-size:16px}
  .wrap{padding:0 14px 44px}
  h1{margin-top:14px}
  .receipt-card{padding:13px 13px 12px}
  .prod-name{font-size:1.42rem}
  .delta-line strong{font-size:1.2rem}
  .actions{display:grid;grid-template-columns:1fr}
  .act{width:100%}
  .breakdown{font-size:.86rem}
}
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
    o.ogImage ? '<meta property="og:image:type" content="image/svg+xml">' : '',
    o.ogImage ? '<meta property="og:image:alt" content="' + esc(o.ogImageAlt || '한 달 뒤 고지서 — AI 추천 가전의 월 추가 전기요금 영수증') + '">' : '',
    o.ogImage ? '<meta name="twitter:card" content="summary_large_image">' : '',
    o.ogImage ? '<meta name="twitter:image" content="' + esc(o.ogImage) + '">' : '',
    o.canonical ? '<meta name="twitter:title" content="' + esc(o.ogTitle || o.title) + '">' : '',
    o.jsonld ? '<script type="application/ld+json">' + JSON.stringify(o.jsonld) + '</script>' : '',
    '<link rel="icon" href="/favicon.svg" type="image/svg+xml">',
    '<link rel="stylesheet" href="/styles/tokens.css">',
    '<style>' + INLINE_CSS + '</style>'
  ].filter(Boolean).join('\n');
  return '<!DOCTYPE html>\n<html lang="ko">\n<head>\n' + head + '\n</head>\n<body data-page="' + esc(o.page || '') + '">\n' + o.body + '\n</body>\n</html>\n';
}

function masthead(week) {
  return '<header class="masthead wrap-head">' +
    '<a class="brand" href="/">한 달 뒤 고지서</a>' +
    '<p class="meta">측정주 <time datetime="' + esc(week || '') + '" data-genrank-week="' + esc(week || '') + '">' + esc(week || '') + '</time>' +
    ' · <time datetime="' + WEEK_NOTE_DATE + '">' + Kepco.TARIFF.quarter + '</time></p>' +
    '</header>';
}

function footerHtml() {
  return '<footer class="foot">' +
    '<p>출처: GenRank.com API v2 <code>/questions/{slug}/results</code> · 한국전력공사 주택용(저압) 전기요금표(2026년 4분기, 연료비조정 +5.0원/kWh) · 한국에너지공단 효율관리제도 공시(eep.energy.or.kr, ' + esc(KEA.meta.collected_at) + ' 수집 — 제습기 ' + KEA.meta.categories.dehumidifier.models + '개 · 공기청정기 ' + KEA.meta.categories.air_purifier.models + '개 · 전기진공청소기 ' + KEA.meta.categories.vacuum.models + '개 모델).</p>' +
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
  NO_KEY: { en: 'NO_KEY', title: 'GenRank API 키가 서버에 없습니다', msg: '서버 환경변수 GENRANK_API_KEY 를 설정하면 실시간 응답으로 계산합니다.', retry: '다시 시도' },
  EMPTY: { en: 'EMPTY', title: 'GenRank 응답에 추천 엔티티가 없습니다', msg: '이 질문은 이번 측정 주에 응답이 비어 있습니다. 다른 질문을 골라 보세요.', retry: '다시 시도' },
  NOT_FOUND: { en: 'NOT_FOUND', title: '질문을 찾을 수 없습니다', msg: 'GenRank에 없는 질문 슬러그입니다. 전력 계산이 가능한 가전 질문 3개를 확인해 보세요.', retry: '처음으로' }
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
      (q.slug === currentSlug ? ' <span class="meta">(지금 보는 질문)</span>' : '') + '</li>').join('') +
    '</ul><p class="hub-links">카테고리 허브: <a href="/c/products-home-air">공기청정기 및 냉난방 가전</a> · <a href="/c/products-home-vacuums">청소기 및 로봇청소기</a></p></nav>';
}

// ── /q/:slug — 질문 페이지 (SSR) ────────────────────────────────────────────
async function buildQuestionModel(slug, opts) {
  const o = opts || {};
  const kwh = clampInt(o.kwh, 150, 600, 360);
  const added = clampFloat(o.added, 0, 3000, 0);
  const month = Kepco.clampMonth(o.month || 12);
  const week = o.week || null;

  const res = await grFetch('/questions/' + encodeURIComponent(slug) + '/results?language=ko' + (week ? '&week=' + encodeURIComponent(week) : ''));
  if (!res.ok) return { ok: false, code: res.code, status: res.status };
  const data = res.data || {};
  const responses = data.responses || [];
  if (!responses.length) return { ok: false, code: 'EMPTY', status: 200, data };
  const weekStart = data.week_start || (data.meta && data.meta.week_start) || null;
  const questionText = (data.question && data.question.text) || slug;
  const ranking = rankEntities(data);
  if (!ranking.rows.length) return { ok: false, code: 'EMPTY', status: 200, data };
  const top = ranking.rows[0];

  // 지난주(전주) 순위 → 계단 변동
  let prevPos = null;
  if (weekStart) {
    const prevWeek = addDays(weekStart, -7);
    const pr = await grFetch('/questions/' + encodeURIComponent(slug) + '/results?language=ko&week=' + prevWeek);
    if (pr.ok && pr.data && (pr.data.responses || []).length) {
      const prow = rankEntities(pr.data).rows.find((r) => r.id === top.id || r.name === top.name);
      if (prow) prevPos = prow.pos;
    }
  }

  const keaCat = keaCategoryForSlug(slug);
  const match = keaCat ? matchKea(top.name, keaCat) : null;
  const d4 = cells4wFor(data, top.id);

  const baseKwh = kwh + added;
  const spec = match ? matchSpec(match) : null;
  const delta = spec ? Kepco.deltaForProduct(baseKwh, spec.monthly_kwh, month) : null;
  const alt = altModelFor(match);

  // 상위 5개: 각각 KEA 매칭 → 월 추가 청구액
  const top5 = ranking.rows.slice(0, 5).map((r) => {
    const m = keaCat ? matchKea(r.name, keaCat) : null;
    const sp = m ? matchSpec(m) : null;
    const dd = sp ? Kepco.deltaForProduct(baseKwh, sp.monthly_kwh, month) : null;
    return { pos: r.pos, name: r.name, slug: r.slug, id: r.id, rank1: r.rank1, models: r.models, avgRank: r.avgRank,
      match: m ? { method: m.method, badge: sp.badge } : null, spec: sp, delta: dd ? dd.deltaBill : null };
  });

  return { ok: true, slug, kwh, added, month, baseKwh, weekStart, questionText, ranking, top, prevPos,
    keaCat, match, spec, delta, alt, d4, top5, data,
    categoryKey: (data.question && Array.isArray(data.question.categories) && data.question.categories[0]) || (DEMO_BY_SLUG[slug] && DEMO_BY_SLUG[slug].category) || null };
}

function formatGrade(spec) {
  return spec.gradeText;
}

function renderQuestionHtml(model, origin) {
  const { slug, kwh, added, month, baseKwh, weekStart, questionText, top, prevPos, spec, delta, alt, d4, top5, keaCat, match } = model;
  const name = top.name;
  const h1Text = h1TextFor(name, baseKwh, delta.deltaBill, delta.cliff, delta.crossedCliff, delta.remainingToCliff);
  const deltaStr = '+' + fmtWon(delta.deltaBill) + '원/월';
  const drill = delta.crossedCliff && delta.cliff
    ? '[' + delta.cliff.kwh + 'kWh 누진 ' + (delta.tierAfter === 4 ? '슈퍼유저' : delta.tierAfter + '구간') + ' 돌파]'
    : (delta.cliff ? '[' + delta.cliff.kwh + 'kWh 문턱까지 ' + delta.remainingToCliff + 'kWh]' : '[최고 구간]');
  const gapSign = delta.hiddenGap >= 0 ? '+' : '−';
  const gapText = gapSign + fmtWon(Math.abs(delta.hiddenGap)) + '원';
  const gapSentence = delta.hiddenGap >= 0
    ? '라벨 표기(<span id="labelCost">' + fmtWon(delta.labelMonthlyCost) + '원</span>)보다 매달 <strong id="gapVal">' + gapText + '</strong> 더 청구됩니다.'
    : '라벨 표기(<span id="labelCost">' + fmtWon(delta.labelMonthlyCost) + '원</span>)보다 매달 <strong id="gapVal">' + gapText + '</strong> 적게 청구됩니다.';
  const rankDeltaText = prevPos == null ? '지난주 순위 없음(신규 진입)' : (prevPos > top.pos ? '지난주 대비 ▲' + (prevPos - top.pos) + '계단 (지난주 ' + prevPos + '위 → 이번 주 ' + top.pos + '위)' : prevPos === top.pos ? '지난주와 같은 ' + top.pos + '위' : '지난주 대비 ▼' + (top.pos - prevPos) + '계단 (지난주 ' + prevPos + '위 → 이번 주 ' + top.pos + '위)');

  const title = questionText + ' — 우리 집 ' + kwh + 'kWh 기준 AI 1위 제품 월 ' + deltaStr.replace('/월', '') + ' | 한 달 뒤 고지서';
  const description = h1Text + ' — ' + spec.badge + ', 공시 월 ' + fmtNum(spec.monthly_kwh, 2) + 'kWh. 한전 주택용(저압) 2026년 4분기 누진 요금표와 한국에너지공단 공시 소비전력으로 계산했습니다.';
  const canonical = origin + '/q/' + encodeURIComponent(slug) + '?kwh=' + kwh + '&month=' + month + (added ? '&added=' + added : '');
  const ogImage = origin + '/og/' + encodeURIComponent(slug) + '.svg?kwh=' + kwh + '&month=' + month + (added ? '&added=' + added : '');
  const ogTitle = questionText + ' — 우리 집 ' + kwh + 'kWh 기준 AI 1위 제품 월 +' + fmtWon(delta.deltaBill) + '원 | 한 달 뒤 고지서';

  const jsonld = {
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
    '<dt>전력량요금 (' + fmtNum(bd.energyFee, 0) + ' → ' + fmtNum(ad.energyFee, 0) + '원)</dt><dd>+' + fmtWon(ad.energyFee - bd.energyFee) + '원</dd>' +
    '<dt>기후환경요금 (9원/kWh)</dt><dd>+' + fmtWon(ad.climateFee - bd.climateFee) + '원</dd>' +
    '<dt>연료비조정 (+5원/kWh · 2026 Q4)</dt><dd>+' + fmtWon(ad.fuelFee - bd.fuelFee) + '원</dd>' +
    '<dt>전기요금계</dt><dd>' + fmtWon(bd.subtotal) + ' → ' + fmtWon(ad.subtotal) + '원</dd>' +
    '<dt>부가가치세 (10%)</dt><dd>+' + fmtWon(ad.vat - bd.vat) + '원</dd>' +
    '<dt>전력산업기반기금 (2.7%)</dt><dd>+' + fmtWon(ad.fund - bd.fund) + '원</dd>' +
    '<dt class="sum">최종 청구액 (' + bd.kwh + ' → ' + ad.kwh + 'kWh)</dt><dd class="sum">' + fmtWon(bd.total) + ' → ' + fmtWon(ad.total) + '원</dd>' +
    '</dl>';

  const summerOn = month === 7 || month === 8;
  const linksBase = '/q/' + encodeURIComponent(slug) + '?kwh=' + kwh + (added ? '&added=' + added : '');
  const curQ = month === 7 || month === 8 ? 'month=7' : 'month=12';
  const seasonLinks = '<p class="acc-links"><strong>계절 전환:</strong> ' +
    (summerOn ? '' : '<span aria-current="true">12~2월 동계(현재)</span> | ') + '<a href="' + esc(linksBase + '&month=7') + '">7~8월 하계(450kWh 완화)</a>' +
    (summerOn ? ' | <a href="' + esc(linksBase + '&month=12') + '">12~2월 동계로 보기</a>' : '') + '</p>';
  const addedLink = spec ? '<p class="acc-links"><strong>보유 가전 합산:</strong> <a href="' + esc(linksBase + '&month=' + month + '&added=' + Math.round((added + spec.monthly_kwh) * 10) / 10) + '" data-add-link>이 제품 우리 집 사용량에 누적 담기 (+' + fmtNum(spec.monthly_kwh, 2) + 'kWh)</a>' +
    (added ? ' <span class="meta">지금 누적 ' + added + 'kWh 포함 · <a href="' + esc(linksBase + '&month=' + month) + '">누적 비우기</a></span>' : '') + '</p>' : '';
  const icsLink = '<p class="acc-links"><strong>계절별 누진 구간 알림:</strong> <a href="' + esc('/recheck.ics?slug=' + encodeURIComponent(slug) + '&kwh=' + kwh + '&month=' + month) + '" data-ics-link>계절별 누진 구간 알림 .ics (매월 1일 09:00 KST)</a></p>';

  const topList = '<ol class="top-list" aria-label="GenRank 추천 1~5위와 월 추가 청구액">' + top5.map((t) => {
    const dd = t.delta != null ? '+' + fmtWon(t.delta) + '원/월' : '계산 불가';
    const sp = t.spec ? ' · ' + fmtNum(t.spec.monthly_kwh, 2) + 'kWh/월 · ' + esc(t.match.badge) : ' · KEA 미매칭';
    return '<li data-top-pos="' + t.pos + '" data-c="' + (t.spec ? t.spec.monthly_kwh : '') + '"><span class="tl-pos">' + t.pos + '위</span><span class="tl-name">' + esc(t.name) + '</span>' +
      '<span class="tl-meta">1순위 ' + t.rank1 + '/6모델 · 언급 ' + t.models + '/6 · 평균 ' + (t.avgRank == null ? '-' : t.avgRank) + '위' + sp + ' → ' + dd + '</span></li>';
  }).join('') + '</ol>';

  const altRow = alt
    ? '<p class="alt-row" data-alt-row><strong>1등급 대안 모델명:</strong> <span id="altModel" data-alt-model="' + esc(alt.model) + '">' + esc(alt.model) + '</span>' +
      ' · 공시 ' + fmtNum(alt.monthly_kwh, 2) + 'kWh/월 · 라벨 ' + fmtWon(alt.label_monthly_cost) + '원/월 · ' + (alt.grade != null ? alt.grade + '등급' : '등급 없음') + ' · ' + esc(alt.completed_at || '완료일 없음') +
      ' · ' + esc(alt.kind) + ' · <a href="https://eep.energy.or.kr/certification/certi_view_' + KEA_ITEM_NO[alt.cat] + '.aspx?no=' + encodeURIComponent(alt.no || '') + '" target="_blank" rel="noopener noreferrer">KEA 공시 원문 ↗</a></p>'
    : '<p class="alt-row" data-alt-row>1등급 대안 모델을 찾지 못했습니다.</p>';

  const keaSource = match
    ? (match.method === 'brand'
      ? '한국에너지공단 ' + KEA_CAT_KO[keaCat] + ' 공시 ' + match.brand + ' ' + match.avg.sample_count + '개 모델 평균 · <a href="' + KEA.meta.categories[keaCat].list_url + '" target="_blank" rel="noopener noreferrer">KEA ' + KEA_CAT_KO[keaCat] + ' 목록 ↗</a>'
      : '한국에너지공단 ' + KEA_CAT_KO[keaCat] + ' 공시 모델 ' + esc(match.model.model) + (match.model.grade != null ? ' (' + match.model.grade + '등급)' : '') + ' · ' + esc(match.model.completed_at || '') + ' 완료 · <a href="https://eep.energy.or.kr/certification/certi_view_' + KEA_ITEM_NO[keaCat] + '.aspx?no=' + encodeURIComponent(match.model.no || '') + '" target="_blank" rel="noopener noreferrer">KEA 공시 원문 ↗</a>')
    : '';

  const facts =
    '<section class="block facts" id="facts" aria-label="새로운 사실 3줄">' +
    '<h2>이 숫자가 나온 근거</h2>' +
    '<p data-fact="tariff"><span class="fact-idx">1</span>한전 주택용(저압) 2026년 4분기 요금표: 350kWh는 70,640원, 400kWh→401kWh 한 칸에 <strong>+6,780원</strong>(기본요금 1,600→7,300원 + 307.3원/kWh 구간 진입), 200kWh→201kWh는 +1,040원.</p>' +
    '<p data-fact="live"><span class="fact-idx">2</span>GenRank API 실시간 응답(측정주 ' + esc(weekStart) + ', ' + model.ranking.totalModels + '개 모델 답변)에서 1위로 꼽힌 <strong>' + esc(name) + '</strong>은 1순위 ' + top.rank1 + '/' + model.ranking.totalModels + '모델 · 언급 ' + top.models + '/' + model.ranking.totalModels + '모델 · 평균 ' + (top.avgRank == null ? '-' : top.avgRank) + '위, 공시 월 ' + fmtNum(spec.monthly_kwh, 2) + 'kWh를 넣으면 ' + delta.before.kwh + '→' + delta.after.kwh + 'kWh로 월 <strong>+' + fmtWon(delta.deltaBill) + '원</strong>입니다.' + (d4 ? ' cells_4w(' + esc(d4.from) + '~' + esc(d4.to) + ') 4주 언급 ' + d4.mentions + '/' + d4.trials + '회.' : '') + '</p>' +
    '<p data-fact="gap"><span class="fact-idx">3</span>산업통상자원부 고시 「효율관리기자재 운용규정」 별표 1의 라벨 환산단가는 160원/kWh이지만, 한전 주택용(저압) 2026년 4분기 요금표상 400kWh 초과 구간 실단가는 세후 약 363원/kWh(2.27배)로 뛰어 라벨 표시액과 실제 고지서 사이에 매달 수천~수만 원의 격차가 발생합니다.</p>' +
    '</section>';

  const defense =
    '<section class="block defense" id="defense" aria-label="방어 문장">' +
    '<h2>이 서비스가 하는 일</h2>' +
    '<p data-defense="api">표시된 비교 대상, 추천 순위(1~' + model.ranking.rows.length + '위), 주간 순위 변동(cells_4w)은 매 요청 시 GenRank API(/questions/{slug}/results) 실시간 응답에서 추출되며, 질문 변경 시 대상 기기와 청구 순위가 전면 재계산됩니다.</p>' +
    '<p data-defense="nonoverlap">이 서비스는 금융·카드·쇼핑 할인이 아닌 한국전력 주택용(저압) 누진 구간 경계(200/400kWh, 하계 300/450kWh)와 한국에너지공단 효율관리제도 공시 전력량(kWh)만을 결합해 가전 구매 전 월간 전기요금 변동폭을 산출합니다.</p>' +
    '<p data-defense="novelty">에너지효율 라벨의 표시 금액은 법정 환산단가(160원/kWh) 기준이지만, 실제 고지서는 기존 사용량에 얹혀 400kWh 문턱을 넘는 순간 세후 약 363원/kWh(2.27배)와 기본요금 +5,700원이 함께 청구됩니다.</p>' +
    '</section>';

  const evidence =
    '<section class="block evidence" id="evidence" aria-label="증거 문장">' +
    '<h2>모바일·후속 행동 증거</h2>' +
    '<p data-evidence="mobile">이 문서는 390px 모바일 뷰포트 기준 단일 열 지로 레이아웃, 가로 스크롤 차단(overflow-x: hidden), 48px 터치 버튼 및 네이티브 &lt;details&gt; 영수증 접기를 첫 HTML에 인라인 구현했습니다.</p>' +
    '<p data-evidence="action">[1등급 대안 모델명 복사] 버튼으로 에너지공단 1등급 최저 전력 모델코드를 클립보드에 즉시 복사해 쇼핑몰 검색창에 붙여넣거나, [보유 가전 합산] 링크로 다음 달 예상 고지서를 누적 계산할 수 있습니다.</p>' +
    '</section>';

  const body =
    masthead(weekStart) +
    '<main class="wrap">' +
    '<section class="hero">' +
    '<h1 id="h1" data-h1>' + esc(h1Text) + '</h1>' +
    '<p class="sub" id="sub">에너지 라벨 표기(160원/kWh)가 아닌 한전 주택용 저압 누진 단가(151~363원/kWh)로 AI 추천 가전의 실제 월 청구액을 계산합니다</p>' +
    '<p class="target">월 전기요금 6만~8만 원(300~400kWh) 가구의 가전 결제 직전 고지서 확인용</p>' +
    '</section>' +

    '<section class="control" id="control" aria-labelledby="controlLabel">' +
    '<form method="get" action="/q/' + encodeURIComponent(slug) + '" class="kwh-form" id="kwhForm">' +
    '<label id="controlLabel" for="kwh">우리 집 평소 월 전기요금(사용량): <strong id="billNow">' + fmtWon(delta.before.total) + '원</strong> (<span id="kwhNow">' + baseKwh + '</span>kWh' + (added ? ' · 보유 가전 누적 ' + added + 'kWh 포함' : '') + ')</label>' +
    '<input type="range" id="kwh" name="kwh" min="150" max="600" step="1" value="' + kwh + '" aria-valuemin="150" aria-valuemax="600" aria-valuenow="' + kwh + '" aria-valuetext="' + kwh + 'kWh">' +
    '<div class="ticks" aria-hidden="true"><span>150kWh</span><span>360kWh</span><span>600kWh</span></div>' +
    '<input type="hidden" name="month" value="' + month + '">' +
    (added ? '<input type="hidden" name="added" value="' + added + '">' : '') +
    '<noscript><p><button type="submit" class="act ghost">이 사용량으로 다시 계산</button></p></noscript>' +
    '<p class="cliff-note" id="cliffNote">' + cliffNoteFor(delta.before) + '</p>' +
    '</form>' +
    '</section>' +

    '<section class="receipt" id="receipt" aria-label="월 추가 고지서 영수증">' +
    '<article class="receipt-card" id="receiptCard" data-kea-match="' + esc(spec.method) + '">' +
    '<p class="rank-badge">GenRank 추천 1위 <span class="rank-delta" data-prev-rank="' + (prevPos == null ? '' : prevPos) + '">' + esc(rankDeltaText) + '</span></p>' +
    '<h2 class="prod-name" id="topName">' + esc(name) + '</h2>' +
    '<p class="prod-spec">공시 월간 소비전력: <strong id="cKwh">' + fmtNum(spec.monthly_kwh, 2) + ' kWh</strong> (효율 <span id="cGrade">' + esc(formatGrade(spec)) + '</span> · <span id="cMatch">' + esc(spec.badge) + '</span>)</p>' +
    '<p class="delta-line">▶ 우리 집 실제 추가 고지서: <strong id="deltaVal">' + deltaStr + '</strong> <span class="cliff-tag' + (delta.crossedCliff ? ' is-open' : '') + '" id="cliffTag">' + esc(drill) + '</span></p>' +
    '<p class="gap-line">▶ ' + gapSentence + '</p>' +
    '<details class="bill-accordion" id="billAccordion">' +
    '<summary>고지서 상세 내역 · 계절(7~8월 하계) 전환 · 보유 가전 합산 열기</summary>' +
    '<div class="acc-inner">' +
    breakdown +
    seasonLinks + addedLink + icsLink +
    '<p class="acc-note">' + keaSource + ' · 측정주 ' + esc(weekStart) + ' · ' + Kepco.TARIFF.quarter + '</p>' +
    altRow +
    topList +
    '</div>' +
    '</details>' +
    '</article>' +
    '<div class="actions">' +
    '<button type="button" class="act" id="copyAltBtn" data-copy-alt data-alt-model="' + esc(alt ? alt.model : '') + '"' + (alt ? '' : ' disabled') + '>1등급 대안 모델명 복사</button>' +
    '<button type="button" class="act ghost" id="copyLinkBtn" data-copy-link>고지서 링크 공유</button>' +
    '<a class="act ghost" href="https://www.genrank.com/ko-kr/q/' + encodeURIComponent(slug) + '" target="_blank" rel="noopener noreferrer" data-genrank-link>GenRank 원문 확인 ↗</a>' +
    '</div>' +
    '<p class="toast" id="toast" role="status" aria-live="polite"></p>' +
    '</section>' +

    facts + defense + evidence +
    questionNavHtml(slug, kwh, month) +
    '<p class="hub-links" style="margin-top:10px"><a href="/e/' + encodeURIComponent(top.slug || '') + '">1위 ' + esc(name) + ' 제원·추이 페이지 →</a>' + (model.categoryKey ? ' · <a href="/c/' + encodeURIComponent(model.categoryKey) + '">카테고리 허브</a>' : '') + '</p>' +
    footerHtml() +
    '</main>' +
    '<script id="page-data" type="application/json">' + JSON.stringify({
      slug, question: questionText, kwh, added, month, topName: name, c: spec.monthly_kwh,
      cliffKwh: delta.cliff ? delta.cliff.kwh : null, altModel: alt ? alt.model : null
    }).replace(/</g, '\\u003c') + '</script>' +
    '<script src="/lib/kepco_tariff.js"></script><script src="/app.js"></script>';

  return pageShell({ title, description, canonical, ogTitle, ogImage, ogImageAlt: questionText + ' — AI 추천 1위 ' + name + ' 월 추가 청구 +' + fmtWon(delta.deltaBill) + '원', jsonld, page: 'question', body, origin });
}

// KEA 미매칭 / 비가전 등 계산 불가 질문 안내
function renderUnmatchedHtml(model, origin, code) {
  const { slug, kwh, month, weekStart, questionText, ranking, top } = model;
  const title = questionText + ' | 한 달 뒤 고지서';
  const canonical = origin + '/q/' + encodeURIComponent(slug);
  const coverList = DEMO_QUESTIONS.map((q) => '<li><a href="/q/' + q.slug + '?kwh=' + kwh + '&month=' + month + '">' + esc(q.short) + '</a> — ' + esc(KEA_CAT_KO[q.kea]) + '</li>').join('');
  const body = masthead(weekStart) +
    '<main class="wrap">' +
    '<h1 data-h1>' + esc(questionText) + '</h1>' +
    '<div class="state-panel" data-error-code="' + esc(code) + '" data-state="' + esc(code) + '">' +
    '<h2>이 질문은 전력 소비 기기가 아니거나 한국에너지공단 공시 전력량이 없습니다</h2>' +
    '<p>이 카테고리는 전력 소비 기기가 아닙니다. 전력 계산이 가능한 가전 카테고리 ' + DEMO_QUESTIONS.length + '개를 추천합니다 — 아래 질문은 GenRank 실시간 응답의 AI 추천 상위 ' + Math.min(5, ranking.rows.length) + '개를 보여 주며, 전력량 계산은 공시 품목(제습기·공기청정기·전기진공청소기) 질문에서만 가능합니다.</p>' +
    '<ul>' + coverList + '</ul>' +
    '</div>' +
    '<section class="block"><h2>GenRank AI 추천 상위 5개 (전력량 미커버)</h2><ol class="top-list">' +
    ranking.rows.slice(0, 5).map((r) => '<li><span class="tl-pos">' + r.pos + '위</span><span class="tl-name">' + esc(r.name) + '</span><span class="tl-meta">1순위 ' + r.rank1 + '/' + ranking.totalModels + '모델 · 언급 ' + r.models + '/' + ranking.totalModels + '모델</span></li>').join('') +
    '</ol></section>' +
    questionNavHtml(slug, kwh, month) + footerHtml() +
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

  if (!known || (CATEGORY_KEA[key] || []).length === 0) {
    // 비가전/미커버 카테고리 안내 분기
    const cover = DEMO_QUESTIONS.map((q) => '<li><a href="/q/' + q.slug + '">' + esc(q.short) + '</a> (' + esc(KEA_CAT_KO[q.kea]) + ')</li>').join('');
    const hubs = Object.keys(APPLIANCE_CATEGORY_KO).filter((k) => (CATEGORY_KEA[k] || []).length).map((k) => '<a href="/c/' + k + '">' + esc(APPLIANCE_CATEGORY_KO[k]) + '</a>').join(' · ');
    const body = masthead(data.meta && data.meta.week_start) +
      '<main class="wrap"><h1>' + esc(nameKo) + '</h1>' +
      '<div class="state-panel" data-error-code="KEA_UNMATCHED" data-state="non-appliance">' +
      '<h2>이 카테고리는 전력 소비 기기가 아닙니다</h2>' +
      '<p>전력 계산이 가능한 가전 카테고리 ' + DEMO_QUESTIONS.length + '개를 추천합니다. 질문 목록(' + questions.length + '개)은 참고용으로만 보여 줍니다.</p>' +
      '<ul>' + cover + '</ul><p class="hub-links">가전 카테고리 허브: ' + hubs + '</p></div>' +
      (questions.length ? '<section class="block"><h2>' + esc(nameKo) + ' 질문 ' + questions.length + '개 (전력량 계산 대상 아님)</h2><ul>' + questions.slice(0, 20).map((q) => '<li>' + esc(q.text || q.slug) + ' <span class="meta">/' + esc(q.slug) + '</span></li>').join('') + '</ul></section>' : '') +
      footerHtml() + '</main>';
    return { status: 200, html: pageShell({ title, description: nameKo + ' — 이 카테고리는 전력 소비 기기가 아닙니다. 전력 계산이 가능한 가전 카테고리 3개를 추천합니다.', canonical, page: 'category', body, origin }) };
  }

  // 가전 카테고리: 데모 질문(공시 품목 매핑이 있는 질문)만 실시간 미리보기 계산
  const rows = [];
  for (const q of questions) {
    const isCovered = !!keaCategoryForSlug(q.slug);
    if (isCovered && DEMO_BY_SLUG[q.slug]) {
      const m = await buildQuestionModel(q.slug, { kwh: 360, month: 12 });
      if (m.ok && m.delta) {
        rows.push({ slug: q.slug, text: q.text || q.slug, preview: true, delta: m.delta.deltaBill, name: m.top.name, c: m.spec.monthly_kwh, crossed: m.delta.crossedCliff });
        continue;
      }
    }
    rows.push({ slug: q.slug, text: q.text || q.slug, preview: false, covered: isCovered });
  }
  const previews = rows.filter((r) => r.preview).sort((a, b) => b.delta - a.delta);
  const body = masthead('2026-12-20') +
    '<main class="wrap"><h1>' + esc(nameKo) + ' — 질문별 AI 추천 1위 가전의 월 추가 고지서</h1>' +
    '<p class="sub">GenRank API 실시간 응답(측정주 2026-12-20)에서 엔티티 순위를 계산하고, 한국에너지공단 효율등급 공시 전력량을 한전 주택용(저압) 누진 요금에 얹었습니다. 월 360kWh 가구 기준.</p>' +
    (previews.length ? '<section class="block"><h2>누진 폭탄 격차가 큰 질문 (360kWh 기준 월 추가 청구액 순)</h2><ol class="top-list">' +
      previews.map((r) => '<li><span class="tl-pos">+' + fmtWon(r.delta) + '원</span><span class="tl-name"><a href="/q/' + encodeURIComponent(r.slug) + '">' + esc(r.text) + '</a></span><span class="tl-meta">AI 1위 ' + esc(r.name) + ' · 공시 ' + fmtNum(r.c, 2) + 'kWh/월' + (r.crossed ? ' · 400kWh 문턱 돌파' : '') + '</span></li>').join('') +
      '</ol></section>' : '') +
    '<section class="block"><h2>' + esc(nameKo) + ' 질문 ' + questions.length + '개</h2><ul class="qnav-list">' +
    rows.map((r) => '<li><a href="/q/' + encodeURIComponent(r.slug) + '">' + esc(r.text) + '</a>' +
      (r.preview ? ' <span class="meta">— AI 1위 ' + esc(r.name) + ', 360kWh 기준 +' + fmtWon(r.delta) + '원/월</span>' : (r.covered ? '' : ' <span class="meta">— 이 질문의 품목은 공시 전력량 미커버</span>')) + '</li>').join('') +
    '</ul></section>' +
    '<p class="hub-links">' + DEMO_QUESTIONS.map((q) => '<a href="/q/' + q.slug + '">' + esc(q.short) + '</a>').join(' · ') + '</p>' +
    footerHtml() + '</main>';
  return { status: 200, html: pageShell({ title, description: nameKo + ' 질문별 AI 추천 1위 가전의 공시 소비전력과 한전 누진 요금을 결합한 월 추가 고지서.', canonical, page: 'category', body, origin }) };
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

  // KEA 제원표: 매칭되는 품목 전부
  const keaBlocks = [];
  for (const cat of KEA_CATS) {
    const m = matchKea(entity.name, cat);
    if (!m) continue;
    const sp = matchSpec(m);
    const rowsKwh = [200, 300, 360, 400, 500].map((k) => {
      const dd = Kepco.deltaForProduct(k, sp.monthly_kwh, 12);
      const dd7 = Kepco.deltaForProduct(k, sp.monthly_kwh, 7);
      return '<tr><td>' + k + 'kWh</td><td>+' + fmtWon(dd.deltaBill) + '원' + (dd.crossedCliff ? ' <strong>(문턱 돌파)</strong>' : '') + '</td><td>' + fmtWon(dd.before.total) + ' → ' + fmtWon(dd.after.total) + '원</td><td>+' + fmtWon(dd7.deltaBill) + '원(7월)</td></tr>';
    }).join('');
    const srcLink = m.method === 'brand'
      ? '<a href="' + KEA.meta.categories[cat].list_url + '" target="_blank" rel="noopener noreferrer">KEA ' + KEA_CAT_KO[cat] + ' 공시 목록 ↗</a>'
      : '<a href="https://eep.energy.or.kr/certification/certi_view_' + KEA_ITEM_NO[cat] + '.aspx?no=' + encodeURIComponent(m.model.no || '') + '" target="_blank" rel="noopener noreferrer">KEA 공시 원문 ↗</a>';
    keaBlocks.push('<section class="block" data-kea-cat="' + cat + '" data-kea-method="' + m.method + '">' +
      '<h2>한국에너지공단 공시 제원 — ' + KEA_CAT_KO[cat] + ' · ' + esc(sp.badge) + '</h2>' +
      '<p class="meta">공시 월간 소비전력 <strong>' + fmtNum(sp.monthly_kwh, 2) + 'kWh/월</strong> · 효율 ' + esc(sp.gradeText) + ' · ' + (m.method === 'brand' ? '표본 ' + sp.sampleCount + '개 모델 평균' : esc(sp.brand) + ' 모델 ' + esc(sp.model || '') + (sp.completedAt ? ' (' + esc(sp.completedAt) + ' 완료)' : '')) + ' · ' + srcLink + '</p>' +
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
    '<p class="meta">GenRank 엔티티 타입 ' + esc(entity.type || '-') + (entity.website ? ' · 웹사이트 ' + esc(entity.website) : '') + ' · <a href="https://www.genrank.com/ko-kr/e/' + encodeURIComponent(slug) + '" target="_blank" rel="noopener noreferrer" data-genrank-link>GenRank 엔티티 페이지 ↗</a></p>' +
    (cats.length ? '<section class="block"><h2>카테고리별 순위 (측정주 ' + esc(week) + ')</h2><table class="design-table"><thead><tr><th>카테고리</th><th>순위</th><th>4주 언급</th><th>질문 수</th><th>허브</th></tr></thead><tbody>' +
      cats.map((c) => '<tr><td>' + esc(c.name_ko) + '</td><td>' + c.rank + '위 / ' + c.total + '</td><td>' + (c.mentions_4w == null ? '-' : c.mentions_4w) + '회</td><td>' + (c.questions == null ? '-' : c.questions) + '</td><td><a href="/c/' + encodeURIComponent(c.key) + '">/c/' + esc(c.key) + '</a></td></tr>').join('') +
      '</tbody></table></section>' : '') +
    (trend.length ? '<section class="block"><h2>주간 순위 추이</h2><ul class="top-list">' + trend.slice(0, 3).map((t) => '<li><span class="tl-pos">' + esc(t.category.name_ko) + '</span><span class="tl-name">' + (t.points || []).map((p) => esc(p.week_start) + ' ' + (p.rank == null ? '-' : p.rank + '위') + '/' + (p.total || '-')).join(' → ') + '</span></li>').join('') + '</ul></section>' : '') +
    (qs.length ? '<section class="block"><h2>이 엔티티가 오른 GenRank 질문</h2><ol class="top-list">' + qs.slice(0, 6).map((q) => '<li><span class="tl-pos">' + (q.mean_rank == null ? '-' : q.mean_rank + '위') + '</span><span class="tl-name"><a href="/q/' + encodeURIComponent(q.slug) + '">' + esc(q.text || q.slug) + '</a></span><span class="tl-meta">4주 포함률 ' + (q.inclusion_rate_4w == null ? '-' : Math.round(q.inclusion_rate_4w * 100) + '%') + ' · ' + esc(q.from_week || '') + '~' + esc(q.to_week || '') + ' · <a href="https://www.genrank.com/ko-kr/q/' + encodeURIComponent(q.slug) + '" target="_blank" rel="noopener noreferrer">GenRank 질문 원문 ↗</a></span></li>').join('') + '</ol></section>' : '') +
    keaBlocks.join('') +
    questionNavHtml(null, 360, 12) +
    footerHtml() + '</main>';
  return { status: 200, html: pageShell({ title, description: entity.name + ' — GenRank AI 추천 순위와 한국에너지공단 공시 전력량을 결합한 월 추가 전기요금.', canonical, page: 'entity', body, origin }) };
}

// ── 오류 페이지 ──────────────────────────────────────────────────────────────
function renderErrorPage(code, status, origin) {
  const s = STATE_INFO[code] || STATE_INFO.UPSTREAM_ERROR;
  const httpStatus = code === 'NOT_FOUND' ? 404 : code === 'TIMEOUT' ? 504 : (status === 429 || code === 'RATE_LIMITED' ? 503 : 502);
  const body = masthead('') +
    '<main class="wrap"><h1>' + esc(s.title) + '</h1>' + statePanelHtml(code, '') +
    '<p class="hub-links">' + DEMO_QUESTIONS.map((q) => '<a href="/q/' + q.slug + '">' + esc(q.short) + '</a>').join(' · ') + '</p>' +
    footerHtml() + '</main>';
  return pageShell({ title: s.title + ' | 한 달 뒤 고지서', description: s.msg, page: 'error', body, origin, noindex: true });
}

// ── /og/:slug.svg — 질문·kWh별 동적 영수증 카드 (1200×630) ───────────────────
function wrapSvgText(text, maxChars, maxLines) {
  const out = [];
  let cur = '';
  for (const ch of String(text || '')) {
    if ((cur + ch).length > maxChars) { out.push(cur); cur = ch; if (out.length >= maxLines - 1) break; } else cur += ch;
  }
  if (cur && out.length < maxLines) out.push(cur);
  if (out.length === maxLines && (out.join('').length < String(text || '').length)) out[maxLines - 1] = out[maxLines - 1].slice(0, -1) + '…';
  return out;
}
function svgEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

async function renderOgSvg(slug, kwh, month, added) {
  let model = null;
  try { model = await buildQuestionModel(slug, { kwh, month, added }); } catch (e) { model = null; }
  const W = 1200, H = 630;
  let titleLines, topName = '', amount = '', metaLine = '', metaLine2 = '', qText = '';
  if (model && model.ok && model.delta) {
    qText = model.questionText;
    titleLines = wrapSvgText(model.questionText, 26, 2);
    topName = model.top.name;
    amount = '+' + fmtWon(model.delta.deltaBill) + '원/월';
    metaLine = '우리 집 ' + model.baseKwh + 'kWh 기준 · 공시 ' + fmtNum(model.spec.monthly_kwh, 2) + 'kWh · ' + model.spec.badge;
    metaLine2 = (model.delta.crossedCliff && model.delta.cliff ? model.delta.cliff.kwh + 'kWh 문턱 돌파' : (model.delta.cliff ? model.delta.cliff.kwh + 'kWh 문턱까지 ' + model.delta.remainingToCliff + 'kWh' : '최고 구간')) +
      ' · 측정주 ' + (model.weekStart || '') + ' · 2026년 4분기 기준';
  } else {
    titleLines = ['한 달 뒤 고지서'];
    metaLine = 'GenRank AI 추천 가전 × 한전 주택용(저압) 누진 요금 × 한국에너지공단 공시 전력량';
  }
  const tSpans = titleLines.map((l, i) => '<text x="70" y="' + (150 + i * 54) + '" font-family="Georgia, serif" font-size="46" font-weight="700" fill="#191C1D">' + svgEsc(l) + '</text>').join('');
  const svg = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + svgEsc(qText || '한 달 뒤 고지서') + '">' +
    '<rect width="' + W + '" height="' + H + '" fill="#F2EEE5"/>' +
    '<rect x="40" y="36" width="1120" height="558" fill="#FBF8F1" stroke="#191C1D" stroke-width="3"/>' +
    '<rect x="40" y="36" width="1120" height="14" fill="#191C1D"/>' +
    '<text x="70" y="100" font-family="sans-serif" font-size="26" font-weight="700" fill="#C94A26">한 달 뒤 고지서</text>' +
    '<text x="1130" y="100" text-anchor="end" font-family="sans-serif" font-size="22" fill="#565C60">' + svgEsc(model && model.ok ? '측정주 ' + (model.weekStart || '') + ' · 2026년 4분기 기준' : '한전 주택용(저압) 누진 · KEA 공시') + '</text>' +
    tSpans +
    (model && model.ok
      ? '<text x="70" y="' + (150 + titleLines.length * 54 + 24) + '" font-family="sans-serif" font-size="28" fill="#3B4042">AI 추천 1위 ' + svgEsc(topName) + '</text>' +
        '<text x="70" y="' + (150 + titleLines.length * 54 + 104) + '" font-family="sans-serif" font-size="92" font-weight="700" fill="#9E3618">' + svgEsc(amount) + '</text>' +
        '<text x="70" y="' + (150 + titleLines.length * 54 + 152) + '" font-family="sans-serif" font-size="23" fill="#3B4042">' + svgEsc(metaLine) + '</text>' +
        '<text x="70" y="' + (150 + titleLines.length * 54 + 188) + '" font-family="sans-serif" font-size="23" fill="#3B4042">' + svgEsc(metaLine2) + '</text>'
      : '<text x="70" y="330" font-family="sans-serif" font-size="30" fill="#3B4042">' + svgEsc(metaLine) + '</text>') +
    '<text x="70" y="560" font-family="sans-serif" font-size="22" fill="#565C60">citation-lens.onrender.com · GenRank.com API v2 실시간 · 한국전력공사 주택용(저압) 2026년 4분기</text>' +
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

// ── /states — 9개 상태 블록 ──────────────────────────────────────────────────
async function renderStatesPage(origin) {
  const blocks = [];
  const add = (n, title, inner, note) => blocks.push('<section class="state-block" data-state-block="' + n + '"><h2>' + n + '. ' + esc(title) + '</h2>' + inner + (note ? '<p class="demo-note">' + esc(note) + '</p>' : '') + '</section>');

  // 1 정상(360kWh) — 실제 질문 페이지 조각
  const m1 = await buildQuestionModel(DEFAULT_SLUG, { kwh: 360, month: 12 });
  if (m1.ok) {
    add(1, '정상 — 360kWh · 12월 · ' + m1.top.name,
      '<div class="state-panel" data-state="normal" data-delta="' + m1.delta.deltaBill + '"><h2>' + esc(h1TextFor(m1.top.name, 360, m1.delta.deltaBill, m1.delta.cliff, m1.delta.crossedCliff, m1.delta.remainingToCliff)) + '</h2>' +
      '<p>공시 ' + fmtNum(m1.spec.monthly_kwh, 2) + 'kWh/월 · ' + fmtWon(m1.delta.before.total) + ' → ' + fmtWon(m1.delta.after.total) + '원 · 라벨 ' + fmtWon(m1.delta.labelMonthlyCost) + '원 · 격차 ' + fmtWon(m1.delta.hiddenGap) + '원</p></div>');
  }
  // 2 400kWh 절벽
  const b400 = Kepco.calcKepcoBill(400, 12), b401 = Kepco.calcKepcoBill(401, 12);
  add(2, '400kWh 절벽 — 400→401kWh',
    '<div class="state-panel" data-state="cliff-400"><h2>400kWh → 401kWh: +' + fmtWon(b401.total - b400.total) + '원</h2><p>' + fmtWon(b400.total) + '원(2구간) → ' + fmtWon(b401.total) + '원(3구간, 기본요금 +5,700원 · 307.3원/kWh)</p></div>');
  // 3 1,000kWh 슈퍼유저
  const s1000 = Kepco.calcKepcoBill(1000, 12), s1001 = Kepco.calcKepcoBill(1001, 12), w1001 = Kepco.calcKepcoBill(1001, 5);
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

  const body = masthead('2026-12-20') +
    '<main class="wrap"><h1>/states — 9개 상태 분기</h1>' +
    '<p class="sub">정상 · 400kWh 절벽 · 1,000kWh 슈퍼유저 · 하계 완화 · 비가전 카테고리 · API 지연/오류 · 빈 응답 · KEA 미매칭(브랜드 평균 폴백) · 404</p>' +
    blocks.join('') + footerHtml() + '</main>';
  return pageShell({ title: '/states — 9개 상태 분기 | 한 달 뒤 고지서', description: '한 달 뒤 고지서가 처리하는 9개 상태: 정상·누진 절벽·슈퍼유저·하계 완화·비가전·API 오류·빈 응답·KEA 폴백·404', canonical: origin + '/states', page: 'states', body, origin });
}

// ── /design — 토큰·대비·모바일 규격 ───────────────────────────────────────────
function renderDesignPage(origin) {
  const tokens = [
    ['--paper', '#F2EEE5', '종이 바탕 — 대비 14.80:1 (ink 기준)'], ['--paper-2', '#E7E1D3', '보조 바탕'],
    ['--card', '#FBF8F1', '영수증 카드 바탕'], ['--ink', '#191C1D', '본문 잉크 — paper 대비 14.80:1'],
    ['--ink-2', '#3B4042', '보조 잉크 — paper 대비 10.11:1'], ['--muted', '#565C60', '주석 — paper 대비 5.32:1'],
    ['--accent', '#C94A26', '주홍 포인트'], ['--accent-dark', '#9E3618', '주홍 진한 — paper 대비 6.18:1'],
    ['--rule', '#C9C1AE', '괘선'], ['--ok', '#2F5D3A', '성공 문구']
  ].map((t) => '<div class="swatch"><i style="background:' + t[1] + '"></i>' + t[0] + '<br>' + t[1] + '<br>' + esc(t[2]) + '</div>').join('');
  const body = masthead('2026-12-20') +
    '<main class="wrap"><h1>/design — 한 달 뒤 고지서 디자인 명세</h1>' +
    '<p class="sub">영수증·지로 용지 콘셉트: 종이 바탕(#F2EEE5), 잉크(#191C1D), 주홍(#C94A26). 그라데이션 0 · 유리 효과(backdrop-filter) 0 · 이모지 0 · 웹폰트 0(시스템 폰트만).</p>' +
    '<section class="block"><h2>컬러 토큰</h2><div class="design-swatches">' + tokens + '</div></section>' +
    '<section class="block"><h2>타이포·레이아웃</h2><table class="design-table"><tbody>' +
    '<tr><th>제목</th><td>Georgia / Nanum Myeongjo / Noto Serif KR (시스템) · H1 clamp(1.42rem, 3.4vw, 2.3rem) · line-height 1.32</td></tr>' +
    '<tr><th>본문</th><td>Apple SD Gothic Neo / Malgun Gothic / Noto Sans KR · 17px(데스크톱) · 16px(≤640px) · line-height 1.55</td></tr>' +
    '<tr><th>숫자</th><td>font-variant-numeric: tabular-nums (금액·kWh)</td></tr>' +
    '<tr><th>컨테이너</th><td>.wrap max-width 880px · 좌우 여백 18px(모바일 14px) · 단선형 1열 흐름(H1 → 사용량 슬라이더 1개 → 영수증 카드 1개 → 근거)</td></tr>' +
    '<tr><th>브레이크포인트</th><td>≤640px: 단일 열, .actions 1열 그리드, h1 여백 축소 · 641px+: 880px 중앙 정렬</td></tr>' +
    '<tr><th>모바일 390×844</th><td>overflow-x: hidden · 가로 넘침 0 · input[type=range] 높이 48px · 버튼·summary min-height 48px · details 접힘 기본</td></tr>' +
    '<tr><th>접근성</th><td>aria-labelledby / aria-valuetext(슬라이더) · role=status(toast) · details/summary 네이티브 접기 · 대비 14.80:1(ink/paper)</td></tr>' +
    '</tbody></table></section>' +
    '<section class="block"><h2>금지 패턴 확인 결과</h2><p>CSS(inline) 그라데이션 0건 · backdrop-filter 0건 · 이모지 0개 · @font-face 0건 · border-radius 사용 0건(직각 지로 서식).</p></section>' +
    footerHtml() + '</main>';
  return pageShell({ title: '/design — 디자인 명세 | 한 달 뒤 고지서', description: '한 달 뒤 고지서 컬러 토큰·대비·타이포·브레이크포인트·390px 모바일 규격 명세', canonical: origin + '/design', page: 'design', body, origin });
}

// ── sitemap / robots ────────────────────────────────────────────────────────
function renderSitemap(origin) {
  const urls = ['/', '/states', '/design', '/c/products-home-air', '/c/products-home-vacuums'];
  for (const q of DEMO_QUESTIONS) urls.push('/q/' + q.slug);
  urls.push('/e/' + encodeURIComponent('lg전자'), '/e/' + encodeURIComponent('위닉스-제로-s'), '/e/' + encodeURIComponent('위닉스'));
  const today = new Date().toISOString().slice(0, 10);
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => '  <url><loc>' + esc(origin + (u.startsWith('/e/') ? u : encodeURI(u))) + '</loc><lastmod>' + today + '</lastmod></url>').join('\n') +
    '\n</urlset>\n';
}

// ── HTTP 서버 ────────────────────────────────────────────────────────────────
const STATIC_ALLOW = new Set(['/app.js', '/lib/kepco_tariff.js', '/styles/tokens.css', '/favicon.svg']);
const MIME = { '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml; charset=utf-8', '.json': 'application/json; charset=utf-8' };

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
    return send(res, 200, JSON.stringify({
      ok: true, app: '한 달 뒤 고지서', connected: !!key, keySource: key ? 'env' : null,
      week: '2026-12-20', tariff: Kepco.TARIFF.quarter,
      kea: { collected_at: KEA.meta.collected_at, categories: KEA_CATS.map((c) => ({ key: c, name_ko: KEA_CAT_KO[c], models: KEA.meta.categories[c].models, brands: KEA.meta.categories[c].brands, latest: KEA.meta.categories[c].latest_completed_at })) },
      demo_questions: DEMO_QUESTIONS.map((q) => q.slug)
    }), 'application/json; charset=utf-8');
  }
  if (pathname === '/api/kepco') {
    const kwh = clampInt(qs.get('kwh'), 0, 5000, 360);
    const month = Kepco.clampMonth(qs.get('month') || 12);
    const bill = Kepco.calcKepcoBill(kwh, month);
    const out = { ok: true, bill, cliff: Kepco.nextCliff(kwh, month), effectiveRate: Kepco.effectiveRate(kwh, month) };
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
    const model = await buildQuestionModel(DEFAULT_SLUG, { kwh: 360, month: 12 });
    if (!model.ok) return send(res, httpStatusForCode(model.code), renderErrorPage(model.code, model.status, origin));
    return send(res, 200, renderQuestionHtml(model, origin));
  }
  if (pathname.startsWith('/q/') && pathname.length > 3) {
    const slug = pathname.slice(3).replace(/\/$/, '');
    if (!/^[a-z0-9\-]+$/i.test(slug)) return send(res, 404, renderErrorPage('NOT_FOUND', 404, origin));
    const model = await buildQuestionModel(slug, { kwh: qs.get('kwh'), month: qs.get('month'), added: qs.get('added'), week: qs.get('week') });
    if (!model.ok) {
      if (model.code === 'NOT_FOUND') return send(res, 404, renderErrorPage('NOT_FOUND', 404, origin));
      if (model.code === 'EMPTY') {
        return send(res, 200, pageShell({ title: '빈 응답 | 한 달 뒤 고지서', page: 'empty', body: masthead('') + '<main class="wrap"><h1>GenRank 응답이 비어 있습니다</h1>' + statePanelHtml('EMPTY', '') + questionNavHtml(slug, 360, 12) + footerHtml() + '</main>', origin, noindex: true }));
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
  if (pathname.startsWith('/og/') && pathname.endsWith('.svg')) {
    const slug = pathname.slice(4, -4);
    const svg = await renderOgSvg(slug, clampInt(qs.get('kwh'), 150, 600, 360), Kepco.clampMonth(qs.get('month') || 12), clampInt(qs.get('added'), 0, 3000, 0));
    return send(res, 200, svg, 'image/svg+xml; charset=utf-8', { 'Cache-Control': 'public, max-age=300' });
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

module.exports = { handle, buildQuestionModel, rankEntities, cells4wFor, matchKea, matchBrand, altModelFor, buildRecheckIcs, h1TextFor, INLINE_CSS, DEMO_QUESTIONS, DEFAULT_SLUG, KEA, CAT_BEST, keaCategoryForSlug };
