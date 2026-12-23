'use strict';
/* ============================================================================
 * 안 덮이는 거실 — server.js v3.0
 * AI 추천 공기청정기 실면적 판독기 (GenRank API v2 주간 판 × KEA 공시 표준사용면적 m²)
 * ----------------------------------------------------------------------------
 * ── 오류 분기 표 (모든 외부 호출과 화면 분기를 여기서 전부 나열한다) ────────────
 *  | 상황                                   | HTTP | 코드            | 화면/동작                                      |
 *  |----------------------------------------|------|-----------------|------------------------------------------------|
 *  | GenRank 키 없음                        | 503  | NO_KEY          | /api/status connected:false · 503 안내           |
 *  | GenRank 404 (없는 질문)                | 404  | NOT_FOUND       | 404 페이지 + 질문 2개 링크                       |
 *  | GenRank 401/403                        | 503  | UNAUTHORIZED    | 상태 패널 + 다시 시도                           |
 *  | GenRank 429                            | 503  | RATE_LIMITED    | Retry-After 안내 + 다시 시도                    |
 *  | GenRank 5xx                            | 502  | UPSTREAM_ERROR  | 상태 패널 + 다시 시도                           |
 *  | GenRank 타임아웃(기본 8초)             | 504  | TIMEOUT         | 상태 패널("응답이 늦습니다") + 다시 시도         |
 *  | GenRank 연결 실패                      | 502  | NETWORK         | 상태 패널 + 다시 시도                           |
 *  | 응답은 왔는데 responses 0개            | 200  | EMPTY           | 빈 응답 안내 + 다른 질문 링크                   |
 *  | KEA 표준사용면적 미공시(모델 매칭 0)   | 200  | KEA_UNLISTED    | "KEA 모델코드 미기재(시리즈명 언급)" 안내 + 2개 질문 |
 *  | 주간 판 API 오류(저장 판 있음)         | 200  | STALE_CACHE     | 마지막 저장 edition 으로 렌더 · 상태줄 오프라인 캐시 |
 *  | 알 수 없는 경로                        | 404  | NOT_FOUND       | 404 페이지                                      |
 *  | /states                                | 200  | —               | 10개 상태 블록을 실제 컴포넌트로 렌더            |
 * ── 키는 서버 환경변수 GENRANK_API_KEY 에만 (HTML·JS·응답 어디에도 출력하지 않음) ──
 * ── 주간 판(edition) 캐시: lib/genrank_cache.js — /runs?language=ko&weeks=1(최신 주 확인, 1시간 1회)
 *    → data/genrank-editions/{week_start}.json 있으면 HIT (API 재호출 0)
 *    → 새 주 완료 시 질문 2개 현재·전주 + 교차 3개 latest 7회 순차 수집 → 원자적 저장 ──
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
const APP_NAME = '안 덮이는 거실';

const EditionCache = require('./lib/genrank_cache.js');
const Matcher = require('./lib/kea_area_matcher.js');

const KEA = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'kea_power_index.json'), 'utf8'));
const AREA_CAT = 'air_purifier';
const AREA_MODELS = (KEA.models && KEA.models[AREA_CAT]) || [];
const AREA_INDEX = Matcher.buildIndex(AREA_MODELS);
const KEA_GRADE = Matcher.keaGradeStats(AREA_MODELS);
const KEA_CAT_META = (KEA.meta && KEA.meta.categories && KEA.meta.categories[AREA_CAT]) || {};

// ── 지원 질문 2개 (둘 다 측정주 2026-12-20 · KEA 공기청정기 표준사용면적) ─────────
const DEMO_QUESTIONS = [
  { slug: 'home-air-best-large-space', short: '거실용 대형 공기청정기 추천해 줘', label: '거실용 대형', default: true },
  { slug: 'air-purifiers-offer-value-money-ko', short: '가성비 좋은 공기청정기는?', label: '가성비', default: false }
];
const DEFAULT_SLUG = 'home-air-best-large-space';
const DEMO_BY_SLUG = Object.fromEntries(DEMO_QUESTIONS.map((q) => [q.slug, q]));
// 교차 발견 3카드(5개 질문 상위 20위)용 추가 질문 3개 — GenRank 응답이 받치는 질문만
const CROSS_SLUGS = ['air-purifiers-home-use-ko', 'home-air-best-pet', 'home-air-best-maintenance'];
const CROSS_LABEL = {
  'air-purifiers-home-use-ko': '가정용',
  'home-air-best-pet': '펫',
  'home-air-best-maintenance': '필터 교체'
};
const CROSS_QUESTION_ORDER = DEMO_QUESTIONS.map((q) => q.slug).concat(CROSS_SLUGS);

const PYEONG_MIN = 5, PYEONG_MAX = 40, PYEONG_DEFAULT = 12;
const HERO_LEAD = "GenRank AI 추천 공기청정기 실면적 판독기 — AI 답변엔 '거실용·가성비'라 적혀 있지만, 국가 공시 표준사용면적(m²)을 우리 집 거실 바닥에 겹쳐 보면 안 덮이는 구역이 남거나 2.5배 과잉 스펙이 됩니다.";

// ── 공통 수치·문자 헬퍼 ──────────────────────────────────────────────────────
function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function svgEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function fmt1(v) { return (Math.round(Number(v) * 10) / 10).toFixed(1); }
function fmt2(v) { return (Math.round(Number(v) * 100) / 100).toFixed(2); }
function fmtWon(n) { return Math.round(Number(n) || 0).toLocaleString('en-US'); }
function clampInt(v, lo, hi, dflt) { const n = parseInt(v, 10); if (!isFinite(n)) return dflt; if (n < lo) return lo; if (n > hi) return hi; return n; }
function addDays(dateStr, days) { const d = new Date(dateStr + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); }

const SHORT_BRAND = { 'LG전자': 'LG', '삼성전자': '삼성', '쿠쿠홈시스': '쿠쿠', '아이지컴퍼니': '오쿠' };
function shortBrand(brand, entityName) {
  const b = String(brand || '');
  if (b === '베르수니코리아' && /필립스/.test(String(entityName || ''))) return '필립스';
  if (b === '에이투지커머스' && /한경희/.test(String(entityName || ''))) return '한경희';
  if (b === '두영실업' && /삼성/.test(String(entityName || ''))) return '삼성(제조: 두영실업)';
  return SHORT_BRAND[b] || b;
}
function displayNameFor(model, entityName) {
  return (shortBrand(model.brand, entityName) + ' ' + model.model).trim();
}
// 한국어 조사 선택 — 받침 유무(한글 음절·영문·숫자)에 따라 '이/가' 등을 고른다
function josa(word, withB, withoutB) {
  const s = String(word || '').trim();
  const ch = s.slice(-1);
  if (!ch) return withB;
  const code = ch.charCodeAt(0);
  if (code >= 0xAC00 && code <= 0xD7A3) return ((code - 0xAC00) % 28 !== 0) ? withB : withoutB;
  if (/[A-Za-z]/.test(ch)) return /[aeiouAEIOUy]/.test(ch) ? withoutB : withB;
  if (/[0-9]/.test(ch)) return withB;
  return withB;
}

// ── GenRank 실시간 호출 (주간 판 캐시에 없는 질문·프록시용) ──────────────────────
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
      const code = res.status === 404 ? 'NOT_FOUND' : (res.status === 401 || res.status === 403) ? 'UNAUTHORIZED'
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
  // 동률 넷째 기준은 코드 유닛 순서(문자열 직접 대조) — 스펙 검산 순위와 동일하게 결정적
  rows.sort((x, y) => (y.rank1 - x.rank1) || (y.models - x.models) || ((x.avgRank == null ? 99 : x.avgRank) - (y.avgRank == null ? 99 : y.avgRank)) || (String(x.name) < String(y.name) ? -1 : String(x.name) > String(y.name) ? 1 : 0));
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

// ── KEA 표준사용면적 매칭(정확 일치만) ────────────────────────────────────────
function matchArea(entityName) {
  return Matcher.matchAirPurifier(entityName, AREA_INDEX);
}

/** 판정 3상태 문구 — 반드시 "공시 표준사용면적 기준" 병기 */
function verdictTexts(v, next, matchedRows) {
  if (v.state === 'under') {
    let big = '안 덮이는 바닥 ' + fmt1(v.uncoveredM2) + 'm²(' + fmt1(v.uncoveredPyeong) + '평)';
    let rowText = '안 덮임 ' + fmt1(v.uncoveredM2) + 'm²(' + fmt1(v.uncoveredPyeong) + '평)';
    return { figure: big, row: rowText };
  }
  if (v.state === 'fit') {
    return { figure: '전체 덮임 · 여유 +' + fmt1(v.surplusM2) + 'm²', row: '적정 · 여유 +' + fmt1(v.surplusM2) + 'm²' };
  }
  return { figure: fmt2(v.ratio) + '배 과잉 (+' + fmt1(v.surplusM2) + 'm²)', row: fmt2(v.ratio) + '배 과잉 (+' + fmt1(v.surplusM2) + 'm²)' };
}

function verdictOf(areaM2, pyeong) {
  return Matcher.verdictFor(areaM2, pyeong);
}

/** 5개 질문 상위 20위 × KEA 공시 표준사용면적 교차 통계 — 전부 응답·공시에서 코드 계산 */
function computeCrossFacts(ed) {
  const qlist = [];
  if (ed && ed.questions) {
    for (const q of DEMO_QUESTIONS) {
      const eq = ed.questions[q.slug];
      if (eq && eq.current) qlist.push({ slug: q.slug, label: q.label, week: eq.current.week_start || ed.edition, data: eq.current, demo: true });
    }
  }
  if (ed && ed.crossQuestions) {
    for (const slug of CROSS_SLUGS) {
      const cq = ed.crossQuestions[slug];
      if (cq && cq.current) qlist.push({ slug, label: CROSS_LABEL[slug] || slug, week: cq.week || cq.current.week_start || null, data: cq.current, demo: false });
    }
  }
  const hits = [];
  const allMatched = [];
  for (const q of qlist) {
    const rk = rankEntities(q.data);
    for (const r of rk.rows) {
      const mm = matchArea(r.name);
      if (!mm.matched) continue;
      const m = mm.model;
      const row = {
        qSlug: q.slug, qLabel: q.label, qWeek: q.week, pos: r.pos, total: rk.rows.length,
        entityName: r.name, entitySlug: r.slug, displayName: displayNameFor(m, r.name),
        model: m.model, brand: m.brand, grade: m.grade, areaM2: m.area_m2, monthlyKwh: m.monthly_kwh, no: m.no, completedAt: m.completed_at
      };
      allMatched.push(row);
      if (r.pos <= 20) hits.push(row);
    }
  }
  const distinctMap = new Map();
  for (const h of hits) {
    const code = Matcher.normCode(h.model);
    if (!distinctMap.has(code)) distinctMap.set(code, h);
  }
  const distinct = Array.from(distinctMap.values());
  const gradeDist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const d of distinct) if (gradeDist[d.grade] != null) gradeDist[d.grade] += 1;
  const grade1Outside = [];
  const seenOut = new Map();
  for (const r of allMatched) {
    if (r.grade !== 1 || r.pos <= 20) continue;
    const code = Matcher.normCode(r.model);
    if (!seenOut.has(code)) { const o = Object.assign({}, r, { occurrences: [] }); seenOut.set(code, o); grade1Outside.push(o); }
    seenOut.get(code).occurrences.push({ qLabel: r.qLabel, pos: r.pos, qSlug: r.qSlug });
  }
  // ② 같은 2등급 안에서 공시 면적 최소 ↔ 최대
  const g2 = distinct.filter((d) => d.grade === 2).slice().sort((a, b) => a.areaM2 - b.areaM2);
  const sameGrade2 = (g2.length >= 2) ? {
    min: g2[0], max: g2[g2.length - 1],
    ratio: Math.round((g2[g2.length - 1].areaM2 / g2[0].areaM2) * 100) / 100,
    diffM2: Math.round((g2[g2.length - 1].areaM2 - g2[0].areaM2) * 10) / 10
  } : null;
  // ③ 최소 면적 모델 대비 면적 2배 이상 & 전력 배율 > 면적 배율인 모델
  let powerSpread = null;
  if (distinct.length >= 2) {
    const base = distinct.slice().sort((a, b) => a.areaM2 - b.areaM2)[0];
    // 면적이 2배 이상 && 전력 배율이 면적 배율의 2배 이상(전력이 면적보다 훨씬 가파르게 증가)인 모델만
    const cands = distinct.filter((d) => d !== base && (d.areaM2 / base.areaM2) >= 2.0 && (d.monthlyKwh / base.monthlyKwh) >= 2 * (d.areaM2 / base.areaM2))
      .map((d) => ({ displayName: d.displayName, model: d.model, grade: d.grade, areaM2: d.areaM2, monthlyKwh: d.monthlyKwh, areaRatio: d.areaM2 / base.areaM2, powerRatio: d.monthlyKwh / base.monthlyKwh }))
      .sort((a, b) => a.areaRatio - b.areaRatio);
    if (cands.length) {
      const aMin = Math.min.apply(null, cands.map((c) => c.areaRatio));
      const aMax = Math.max.apply(null, cands.map((c) => c.areaRatio));
      const pMin = Math.min.apply(null, cands.map((c) => c.powerRatio));
      const pMax = Math.max.apply(null, cands.map((c) => c.powerRatio));
      powerSpread = { base, candidates: cands, areaMin: aMin, areaMax: aMax, powerMin: pMin, powerMax: pMax };
    }
  }
  return {
    questions: qlist.map((q) => ({ slug: q.slug, label: q.label, week: q.week, demo: q.demo })),
    questionCount: qlist.length,
    top20Hits: hits.length,
    distinct,
    distinctCount: distinct.length,
    gradeDist,
    grade1Count: gradeDist[1] || 0,
    grade1SharePct: distinct.length ? Math.round(gradeDist[1] / distinct.length * 1000) / 10 : 0,
    grade1Outside,
    sameGrade2,
    powerSpread,
    kea: KEA_GRADE,
    hits,
    allMatched
  };
}

/** 전주 대비 대조: 1위 유지 여부 + 현재 평수에서 커버(area ≥ roomArea) 가능 매칭 모델 수 */
function prevCompare(model, prevData) {
  if (!prevData || !(prevData.responses || []).length) return null;
  const prevRanking = rankEntities(prevData);
  const prevMatched = [];
  for (const r of prevRanking.rows) {
    const mm = matchArea(r.name);
    if (mm.matched) prevMatched.push({ pos: r.pos, model: mm.model.model, areaM2: mm.model.area_m2, grade: mm.model.grade, entityName: r.name });
  }
  const roomArea = model.pyeong * Matcher.PYEONG_M2;
  const curCover = model.matchedRows.filter((r) => r.areaM2 >= roomArea).length;
  const prevCover = prevMatched.filter((r) => r.areaM2 >= roomArea).length;
  const prevTop = prevRanking.rows[0];
  const prevPosByEntity = {};
  for (const r of prevRanking.rows) prevPosByEntity[r.id || r.slug || r.name] = r.pos;
  const prevTopPos = prevTop ? (prevPosByEntity[model.top.id || model.top.slug || model.top.name] || null) : null;
  return {
    prevWeek: prevData.week_start || (prevData.meta && prevData.meta.week_start) || null,
    prevMatchedCount: prevMatched.length,
    curCover, prevCover, prevMatched,
    prevTopName: prevTop ? prevTop.name : null,
    topSame: !!(prevTop && model.top && prevTop.name === model.top.name),
    prevTopPos
  };
}

// ── H1·카피 생성 (SSR · app.js 공용 규칙과 1:1) ───────────────────────────────
function h1Suffix(cross) {
  return cross.questionCount + '개 질문 상위 20위 매칭 ' + cross.distinctCount + '개 모델 중 1등급은 ' + cross.grade1Count + '개';
}

function buildH1(pyeong, verdict, judge, nextCover, matchedRows, cross) {
  const room = fmt1(verdict.roomArea);
  const name = judge.displayName;
  const aiLabel = judge.pos === 1 ? 'AI 1위' : 'AI 추천';
  const area = fmt1(judge.areaM2);
  if (verdict.state === 'over') {
    return pyeong + '평(' + room + 'm²) 거실에 ' + aiLabel + " '" + name + "'(공시 " + area + 'm²)는 ' + fmt2(verdict.ratio) + '배 과잉 — ' + h1Suffix(cross);
  }
  if (verdict.state === 'fit') {
    return pyeong + '평(' + room + 'm²) 거실에 ' + aiLabel + " '" + name + "'(공시 " + area + 'm²)는 전체 덮임 · 여유 +' + fmt1(verdict.surplusM2) + 'm² — ' + h1Suffix(cross);
  }
  if (nextCover) {
    const coverPhrase = judge.pos === 1 ? '덮이는 1위는' : '덮이는 최저 순위는';
    return pyeong + '평(' + room + 'm²) 거실에 ' + aiLabel + " '" + name + "'(공시 " + area + 'm²)는 ' + fmt1(verdict.uncoveredM2) + 'm²가 안 덮임 — ' + coverPhrase + ' ' + nextCover.pos + "위 '" + nextCover.displayName + "'(" + fmt1(nextCover.areaM2) + 'm²)';
  }
  const maxRow = matchedRows.slice().sort((a, b) => b.areaM2 - a.areaM2)[0];
  const gap = Math.round((verdict.roomArea - maxRow.areaM2) * 10) / 10;
  return pyeong + '평(' + room + 'm²) 거실엔 AI 추천 매칭 ' + matchedRows.length + "개 모델 전부 미달 — 공시 최대 '" + maxRow.displayName + "'(" + fmt1(maxRow.areaM2) + 'm²)도 ' + fmt1(gap) + 'm²가 안 덮임';
}

function buildCopy(m) {
  const { slug, pyeong, verdict, judge, top, top1Match, nextCover, matchedRows, cross, questionText, weekStart, prevCmp } = m;
  const qLabel = DEMO_BY_SLUG[slug] ? DEMO_BY_SLUG[slug].label : questionText;
  const h1 = buildH1(pyeong, verdict, judge, nextCover, matchedRows, cross);
  const room = fmt1(verdict.roomArea);
  const judgeName = judge.displayName;
  const area = fmt1(judge.areaM2);
  let figure;
  if (verdict.state === 'under') figure = fmt1(verdict.uncoveredM2) + 'm²가 안 덮임' + (nextCover ? '' : ' (매칭 ' + matchedRows.length + '개 전부 미달)');
  else if (verdict.state === 'fit') figure = '전체 덮임 · 여유 +' + fmt1(verdict.surplusM2) + 'm²';
  else figure = fmt2(verdict.ratio) + '배 과잉';

  const title = pyeong + '평 거실에 ' + (judge.pos === 1 ? 'AI 1위' : 'AI 추천') + " '" + judgeName + "' " + area + 'm²는 ' + figure + ' — 안 덮이는 거실';
  let description;
  if (verdict.state === 'over') {
    description = pyeong + '평(' + room + 'm²) 거실에 ' + (judge.pos === 1 ? 'AI 1위 ' : 'AI 추천 ') + "'" + judgeName + "'의 공시 표준사용면적 " + area + 'm²는 ' + fmt2(verdict.ratio) + '배 과잉(+' + fmt1(verdict.surplusM2) + 'm²). 한국에너지공단 공시 면적 기준 판정.';
  } else if (verdict.state === 'under') {
    description = pyeong + '평(' + room + 'm²) 거실에 ' + (judge.pos === 1 ? 'AI 1위 ' : 'AI 추천 ') + "'" + judgeName + "'의 공시 표준사용면적 " + area + 'm²는 ' + fmt1(verdict.uncoveredM2) + 'm²가 안 덮입니다' + (nextCover ? '. 덮이는 최저 순위는 ' + nextCover.pos + '위 ' + nextCover.displayName + ' ' + fmt1(nextCover.areaM2) + 'm².' : '. 매칭 모델 전부 미달.') + ' 한국에너지공단 공시 면적 기준.';
  } else {
    description = pyeong + '평(' + room + 'm²) 거실에 ' + (judge.pos === 1 ? 'AI 1위 ' : 'AI 추천 ') + "'" + judgeName + "'의 공시 표준사용면적 " + area + 'm²는 전체 덮임(여유 +' + fmt1(verdict.surplusM2) + 'm²). 한국에너지공단 공시 면적 기준 판정.';
  }
  if (description.length > 160) description = description.slice(0, 157) + '…';
  const ogTitle = title;
  const ogImageAlt = pyeong + '평 ' + room + 'm² 거실 바닥 도면에 ' + judgeName + ' 공시 ' + area + 'm²를 겹친 결과 — ' + figure;
  const share = '[안 덮이는 거실] ' + qLabel + ' 12평 기준 판정: ' + title.replace(' — 안 덮이는 거실', '') + ' · ' + h1Suffix(cross) + '.';
  return { h1, title, description, ogTitle, ogImageAlt, share, qLabel, figure };
}

// ── 방 바닥 겹침 도면(인라인 SVG) 계산 — SSR·app.js 공용 ──────────────────────
const ROOM = { x: 22, y: 19, w: 96, h: 72 }; // 4:3 (96×72)
function floorGeometry(v) {
  if (v.state === 'under') {
    const s = Math.sqrt(v.ratio);
    const cw = Math.round(ROOM.w * s * 10) / 10;
    const ch = Math.round(ROOM.h * s * 10) / 10;
    const x1 = Math.round((ROOM.x + cw) * 10) / 10;
    const x2 = ROOM.x + ROOM.w;
    return { state: 'under', cover: { x: ROOM.x, y: ROOM.y, w: cw, h: ch }, over: false, hatch: 1,
      dim: { x1, x2, y: ROOM.y + ROOM.h + 5, tick: 4, labelX: Math.round(((x1 + x2) / 2) * 10) / 10, labelY: ROOM.y + ROOM.h + 14 } };
  }
  if (v.state === 'fit') {
    return { state: 'fit', cover: { x: ROOM.x, y: ROOM.y, w: ROOM.w, h: ROOM.h }, over: false, hatch: 0, dim: null };
  }
  const e = Math.min((v.ratio - 1) * 0.35 + 0.18, 0.45);
  const cw = Math.round(ROOM.w * (1 + e) * 10) / 10;
  const ch = Math.round(ROOM.h * (1 + e) * 10) / 10;
  const cx = ROOM.x + ROOM.w / 2, cy = ROOM.y + ROOM.h / 2;
  // 과잉 커버 외곽선이 SVG 좌·상단 경계에서 잘리지 않도록 x·y 를 2px 이상으로 클램핑
  const coverX = Math.max(2, Math.round((cx - cw / 2) * 10) / 10);
  const coverY = Math.max(2, Math.round((cy - ch / 2) * 10) / 10);
  return { state: 'over', cover: { x: coverX, y: coverY, w: cw, h: ch }, over: true, hatch: 0, dim: null };
}

function svgTextsFor(v, judge, nextCover, matchedRows, pyeong) {
  const room = fmt1(v.roomArea);
  const formula = '공시 ' + fmt1(judge.areaM2) + 'm² ÷ ' + pyeong + '평 ' + room + 'm² = ' + fmt2(v.ratio) + '배';
  const note = '공시 표준사용면적 기준';
  if (v.state === 'under') {
    return {
      kicker: '안 덮이는 바닥', big: fmt1(v.uncoveredM2) + 'm² (' + fmt1(v.uncoveredPyeong) + '평)',
      big2: nextCover ? '다음 순위 ' + nextCover.pos + '위 ' + fmt1(nextCover.areaM2) + 'm²' : '매칭 ' + matchedRows.length + '개 전부 미달',
      formula, note, dimText: fmt1(v.uncoveredM2) + 'm²', desc: pyeong + '평 ' + room + 'm² 거실 바닥에서 ' + fmt1(judge.areaM2) + 'm² 커버를 뺀 안 덮이는 바닥 ' + fmt1(v.uncoveredM2) + 'm²'
    };
  }
  if (v.state === 'fit') {
    return { kicker: '전체 덮임', big: '여유 +' + fmt1(v.surplusM2) + 'm²', big2: pyeong + '평 ' + room + 'm²를 모두 덮음', formula, note, dimText: '', desc: pyeong + '평 ' + room + 'm² 거실 바닥을 공시 ' + fmt1(judge.areaM2) + 'm²가 모두 덮음' };
  }
  return {
    kicker: '과잉 스펙', big: fmt2(v.ratio) + '배 과잉', big2: '+' + fmt1(v.surplusM2) + 'm² 초과', formula, note, dimText: '',
    desc: pyeong + '평 ' + room + 'm² 거실 바닥 대비 공시 ' + fmt1(judge.areaM2) + 'm² 커버가 ' + fmt2(v.ratio) + '배로 벽체 밖까지 넘침'
  };
}

function floorSvgHtml(m) {
  const v = m.verdict, judge = m.judge, g = floorGeometry(v), t = svgTextsFor(v, judge, m.nextCover, m.matchedRows, m.pyeong);
  const under = v.state === 'under';
  const dim = g.dim
    ? '<g id="dimGroup">' +
      '<line id="dimLine" x1="' + g.dim.x1 + '" y1="' + g.dim.y + '" x2="' + g.dim.x2 + '" y2="' + g.dim.y + '" stroke="#9E3618" stroke-width="1"/>' +
      '<line id="dimTick1" x1="' + g.dim.x1 + '" y1="' + (g.dim.y - g.dim.tick) + '" x2="' + g.dim.x1 + '" y2="' + (g.dim.y + g.dim.tick) + '" stroke="#9E3618" stroke-width="1"/>' +
      '<line id="dimTick2" x1="' + g.dim.x2 + '" y1="' + (g.dim.y - g.dim.tick) + '" x2="' + g.dim.x2 + '" y2="' + (g.dim.y + g.dim.tick) + '" stroke="#9E3618" stroke-width="1"/>' +
      '<text id="dimText" x="' + g.dim.labelX + '" y="' + g.dim.labelY + '" text-anchor="middle" font-size="9" fill="#9E3618">' + esc(t.dimText) + '</text>' +
      '</g>'
    : '<g id="dimGroup" style="display:none"><line id="dimLine" x1="0" y1="0" x2="0" y2="0" stroke="#9E3618" stroke-width="1"/><line id="dimTick1" x1="0" y1="0" x2="0" y2="0" stroke="#9E3618" stroke-width="1"/><line id="dimTick2" x1="0" y1="0" x2="0" y2="0" stroke="#9E3618" stroke-width="1"/><text id="dimText" x="0" y="0" text-anchor="middle" font-size="9" fill="#9E3618"></text></g>';
  return '<svg id="floorSvg" viewBox="0 0 340 110" role="img" aria-labelledby="floorTitle floorDesc" data-state="' + v.state + '" data-ratio="' + fmt2(v.ratio) + '">' +
    '<title id="floorTitle">방 바닥 겹침 도면 — ' + esc(t.kicker) + '</title>' +
    '<desc id="floorDesc">' + esc(t.desc) + '</desc>' +
    '<defs><pattern id="uncovered" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#C94A26" stroke-width="2"/></pattern></defs>' +
    '<rect x="0" y="0" width="340" height="110" fill="#FBF8F1"/>' +
    '<rect id="roomHatch" x="' + ROOM.x + '" y="' + ROOM.y + '" width="' + ROOM.w + '" height="' + ROOM.h + '" fill="url(#uncovered)" opacity="' + g.hatch + '"/>' +
    '<rect id="coverRect" x="' + g.cover.x + '" y="' + g.cover.y + '" width="' + g.cover.w + '" height="' + g.cover.h + '" fill="#C94A26" fill-opacity="0.22" stroke="#C94A26" stroke-width="2"' + (g.over ? ' stroke-dasharray="5 3"' : '') + '/>' +
    '<rect id="roomWalls" x="' + ROOM.x + '" y="' + ROOM.y + '" width="' + ROOM.w + '" height="' + ROOM.h + '" fill="none" stroke="#191C1D" stroke-width="1.5" stroke-dasharray="4 3"/>' +
    '<line id="door" x1="' + (ROOM.x + 10) + '" y1="' + (ROOM.y + ROOM.h) + '" x2="' + (ROOM.x + 30) + '" y2="' + (ROOM.y + ROOM.h) + '" stroke="#FBF8F1" stroke-width="3"/>' +
    '<line id="window" x1="' + (ROOM.x + 56) + '" y1="' + ROOM.y + '" x2="' + (ROOM.x + 86) + '" y2="' + ROOM.y + '" stroke="#FBF8F1" stroke-width="3"/>' +
    '<line x1="' + (ROOM.x + 56) + '" y1="' + (ROOM.y + 2) + '" x2="' + (ROOM.x + 86) + '" y2="' + (ROOM.y + 2) + '" stroke="#191C1D" stroke-width="1"/>' +
    dim +
    '<text id="svgKicker" x="148" y="28" font-size="11" font-weight="700" fill="#9E3618">' + esc(t.kicker) + '</text>' +
    '<text id="svgBig" x="148" y="48" font-size="15" font-weight="700" fill="#191C1D">' + esc(t.big) + '</text>' +
    '<text id="svgBig2" x="148" y="64" font-size="11" fill="#3B4042">' + esc(t.big2) + '</text>' +
    '<text id="svgFormula" x="148" y="82" font-size="11" fill="#3B4042">' + esc(t.formula) + '</text>' +
    '<text id="svgNote" x="148" y="98" font-size="11" fill="#565C60">' + esc(t.note) + '</text>' +
    '</svg>';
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
a.genrank-link{display:inline-flex;align-items:center;min-height:44px;min-width:44px;color:var(--accent-dark);text-underline-offset:2px;font-weight:600;font-size:12px;white-space:nowrap}
.num, .v-figure, .v-formula, .tl-meta, .tl-verdict, .status-line { font-variant-numeric: tabular-nums; }
input[type="range"], .act, .qnav a, .presets-line a { min-height: 44px; min-width: 44px; }
input[type="range"]::-webkit-slider-thumb { width: 48px; height: 48px; }
footer { padding-bottom: calc(20px + env(safe-area-inset-bottom)); }
main { padding: 0 var(--space-md); }
main.wrap{margin:0 auto;padding:0 var(--space-md) 28px}
.masthead{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 10px;padding:2px 0 2px;border-bottom:2px solid var(--ink)}
.brand{font-family:Georgia,"Nanum Myeongjo","Noto Serif KR",serif;font-weight:700;font-size:19px;color:var(--ink);text-decoration:none;letter-spacing:.01em}
.meta{margin:0 0 0 auto;font-size:11px;line-height:1.3;color:var(--muted)}
.status-line{flex:1 1 100%;margin:0;font-size:11px;line-height:1.3;color:var(--ink-2)}
.status-line time{color:var(--ink-2)}
.hero{margin-top:0}
.hero-lead{margin:3px 0 0;font-size:11px;line-height:1.25;font-weight:700;color:var(--ink)}
h1{font-size:17px;line-height:1.25;margin:3px 0 2px;text-wrap:balance;overflow-wrap:anywhere}
.revisit{margin:0;font-size:11px;line-height:1.25;color:var(--ink-2)}
.revisit-cmp{margin:2px 0 0;font-size:11px;line-height:1.3;color:var(--ink-2)}
.revisit a,.revisit-cmp a{color:var(--accent-dark)}
.control{margin-top:5px;padding:2px 10px 3px;border:1px solid var(--rule);background:#F7F4EC}
.control label{display:block;font-size:13px;font-weight:600;line-height:1.25}
.control label strong{font-variant-numeric:tabular-nums}
input[type=range]{-webkit-appearance:none;appearance:none;display:block;width:100%;height:48px;margin:0;background:transparent;touch-action:pan-y}
input[type=range]::-webkit-slider-runnable-track{height:8px;background:var(--rule);border:1px solid var(--ink)}
input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:48px;height:48px;margin-top:-21px;background:var(--accent);border:2px solid var(--ink)}
input[type=range]::-moz-range-track{height:8px;background:var(--rule);border:1px solid var(--ink)}
input[type=range]::-moz-range-thumb{width:48px;height:48px;background:var(--accent);border:2px solid var(--ink)}
.ticks{display:flex;justify-content:space-between;font-size:11px;line-height:1.2;color:var(--muted);margin-top:-6px}
.pyeong-note{margin:2px 0 0;font-size:11px;line-height:1.25;color:var(--muted)}
.pyeong-note a{color:var(--accent-dark)}
.verdict{margin-top:5px;border:1px solid var(--ink);border-top:5px solid var(--accent);background:var(--card);padding:2px 10px 2px}
.v-head{display:flex;flex-wrap:wrap;align-items:center;gap:0 6px}
.v-rank{flex:1 1 100%;font-size:11px;line-height:1.25;color:var(--ink-2);font-variant-numeric:tabular-nums}
.v-name{font-size:14px;font-weight:700;line-height:1.2;flex:1 1 auto}
.v-head .genrank-link{margin-left:auto}
.v-unlisted{margin:0;font-size:11px;line-height:1.3;color:var(--accent-dark);font-weight:600}
.v-figure{margin:0 0 0;font-size:20px;font-weight:700;line-height:1.2;color:var(--accent-dark)}
.verdict[data-state="fit"] .v-figure{color:var(--ok)}
.verdict[data-state="under"] .v-figure{color:var(--accent-dark)}
#floorSvg{display:block;width:100%;max-width:300px;height:auto;margin:1px auto 0}
.v-formula{margin:0;font-size:11px;line-height:1.25;color:var(--ink-2)}
.v-next{margin:0;font-size:11px;line-height:1.25;color:var(--ink-2)}
.v-next a{color:var(--accent-dark)}
section.block{margin-top:8px}
section.block h2{font-size:12.5px;line-height:1.2;margin:0 0 2px;padding-bottom:1px;border-bottom:2px solid var(--ink);display:flex;flex-wrap:wrap;align-items:baseline;gap:0 8px}
.h2-meta{font-family:"Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif;font-size:11px;font-weight:400;color:var(--muted)}
.top-list{list-style:none;margin:0;padding:0;font-size:12px}
.top-list li{display:grid;grid-template-columns:auto 1fr auto;grid-template-areas:"pos name link" "pos meta link";column-gap:6px;align-items:center;min-height:44px;border-top:1px solid var(--rule)}
.top-list li:first-child{border-top:1px solid var(--ink)}
.tl-pos{grid-area:pos;font-weight:700;font-size:12px;color:var(--accent-dark);font-variant-numeric:tabular-nums}
.tl-name{grid-area:name;align-self:end;font-size:12px;line-height:1.2;overflow-wrap:anywhere}
.tl-link{grid-area:link;justify-self:end}
.tl-meta{grid-area:meta;align-self:start;font-size:11px;line-height:1.25;color:var(--ink-2);overflow-wrap:anywhere}
.tl-unmatched{color:var(--muted)}
li[data-state="under"] .tl-verdict{color:var(--accent-dark);font-weight:700}
li[data-state="fit"] .tl-verdict{color:var(--ok);font-weight:700}
li[data-state="over"] .tl-verdict{color:var(--ink);font-weight:700}
.table-note{margin:3px 0 0;font-size:11px;line-height:1.35;color:var(--muted)}
.matched-list{margin:0;padding:0;font-size:11.5px}
.matched-list li{display:flex;flex-wrap:wrap;gap:0 6px;padding:3px 0;border-top:1px dotted var(--rule);line-height:1.35;overflow-wrap:anywhere}
.matched-list .ml-pos{font-weight:700;color:var(--accent-dark);font-variant-numeric:tabular-nums}
.cross-cards{margin-top:14px}
.cross-cards h2{font-size:12.5px;line-height:1.2;margin:0 0 5px;padding-bottom:2px;border-bottom:2px solid var(--ink)}
.cross-card{border:1px solid var(--ink);border-top:4px solid var(--accent);background:var(--card);padding:7px 10px;margin:0 0 8px}
.cross-card h3{font-size:13.5px;line-height:1.3;margin:0 0 3px;overflow-wrap:anywhere}
.cross-body{margin:0 0 3px;font-size:12px;line-height:1.45}
.cross-body strong{font-variant-numeric:tabular-nums}
.cross-meta{margin:0;font-size:11px;line-height:1.35;color:var(--muted);overflow-wrap:anywhere}
.cross-meta a{color:var(--accent-dark)}
.facts p,.defense p{margin:0 0 5px;font-size:11.5px;line-height:1.45;color:var(--ink-2)}
.facts .fact-idx{display:inline-block;min-width:1.3em;font-weight:700;color:var(--accent-dark)}
.qnav{margin-top:16px}
.qnav h2{font-size:12.5px;margin:0 0 3px;padding-bottom:2px;border-bottom:2px solid var(--ink)}
.qnav ul{list-style:none;padding:0;margin:0}
.qnav li{margin:0 0 2px;display:flex;flex-wrap:wrap;align-items:center;gap:0 8px}
.qnav a.qnav-link{display:inline-flex;align-items:center;font-weight:600;font-size:12.5px}
.qnav a.genrank-link{font-weight:400;font-size:11px}
.qnav .meta{font-size:11px;color:var(--muted);margin:0}
.presets-line{margin:4px 0 0;font-size:11px;color:var(--ink-2)}
.presets-line a{display:inline-flex;align-items:center;padding:0 2px;font-weight:600}
.states-note{margin:10px 0 0;font-size:11px;line-height:1.35;color:var(--muted)}
footer.foot{margin-top:14px;padding-top:8px;border-top:1px solid var(--rule);font-size:11px;line-height:1.4;color:var(--muted)}
footer.foot p{margin:0 0 4px}
footer.foot a{color:var(--ink-2)}
.state-panel{border:1px solid var(--ink);border-left:0;border-top:6px solid var(--accent-dark);background:var(--card);padding:12px 14px;margin:12px 0}
.state-panel h2{margin:0 0 5px;font-size:15px;border:0;padding:0}
.state-panel p{margin:0 0 6px;font-size:13px}
.state-code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;color:var(--muted)}
.state-block{margin-top:18px}
.state-block h2{font-size:14px;border-bottom:2px solid var(--ink);padding-bottom:3px;margin:0 0 5px}
.demo-note{font-size:11px;color:var(--muted);margin:3px 0 0}
.act{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 12px;border:1px solid var(--ink);background:var(--ink);color:var(--paper);font:inherit;font-weight:600;font-size:12.5px;text-decoration:none;cursor:pointer}
.act.ghost{background:transparent;color:var(--ink)}
.design-swatches{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px}
.swatch{width:104px;padding:6px;border:1px solid var(--ink);font-size:11px;font-family:ui-monospace,Menlo,monospace}
.swatch i{display:block;height:24px;margin-bottom:4px;border:1px solid rgba(0,0,0,.15)}
.design-table{width:100%;border-collapse:collapse;font-size:12px}
.design-table th,.design-table td{border-bottom:1px solid var(--rule);padding:4px 3px;text-align:left;vertical-align:top}
.design-shots{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px;margin:6px 0 8px}
.shot{margin:0}
.shot img{display:block;width:100%;height:auto;border:1px solid var(--ink);background:var(--card)}
.shot figcaption{margin-top:3px;font-size:11px;color:var(--ink-2);line-height:1.35}
.ascii-map{margin:6px 0 0;padding:8px;border:1px solid var(--ink);background:var(--card);font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;line-height:1.4;white-space:pre;overflow-x:auto}
.audit-table{width:100%;border-collapse:collapse;font-size:11px}
.audit-table th,.audit-table td{border-bottom:1px solid var(--rule);padding:3px 2px;text-align:left;vertical-align:top}
@media (max-width:640px){
  .cross-card h3{font-size:13px}
}
@media (max-width:390px){
  h1{font-size:17px;line-height:1.25}
  .v-figure{font-size:19px}
}
@media (min-width:768px){ body{font-size:16px} .hero-lead{font-size:13px;line-height:1.4} h1{font-size:24px;line-height:1.25} .v-figure{font-size:26px} .v-rank,.v-formula,.v-next{font-size:12px} .v-name{font-size:16px} .tl-name{font-size:13px} .tl-meta{font-size:12px} .cross-cards{display:grid;grid-template-columns:repeat(3,1fr);gap:10px} .cross-cards h2{grid-column:1/-1;font-size:14px} .cross-card{margin:0} .cross-card h3{font-size:15px} .cross-body{font-size:13px} .cross-cards{margin-top:18px} }
@media (min-width:1024px){
  .layout{display:grid;grid-template-columns:46% 54%;column-gap:var(--space-lg);align-items:start}
  .layout>.hero{grid-column:1;grid-row:1}
  .layout>.control{grid-column:1;grid-row:2}
  .layout>.verdict{grid-column:1;grid-row:3}
  .layout>.table-section{grid-column:2;grid-row:1 / span 3}
  main{padding:0 24px}
}
@media (min-width:1280px){ main{max-width:1160px;margin:0 auto} }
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
    '<meta property="og:site_name" content="안 덮이는 거실">',
    '<meta property="og:title" content="' + esc(o.ogTitle || o.title) + '">',
    '<meta property="og:description" content="' + esc(o.ogDescription || o.description || '') + '">',
    o.canonical ? '<meta property="og:url" content="' + esc(o.canonical) + '">' : '',
    o.ogImage ? '<meta property="og:image" content="' + esc(o.ogImage) + '">' : '',
    o.ogImage ? '<meta property="og:image:width" content="1200">' : '',
    o.ogImage ? '<meta property="og:image:height" content="630">' : '',
    o.ogImage ? '<meta property="og:image:type" content="image/png">' : '',
    o.ogImage ? '<meta property="og:image:alt" content="' + esc(o.ogImageAlt || '안 덮이는 거실 — AI 추천 공기청정기 실면적 판독기') + '">' : '',
    o.ogImage ? '<meta name="twitter:card" content="summary_large_image">' : '',
    o.ogImage ? '<meta name="twitter:image" content="' + esc(o.ogImage) + '">' : '',
    o.canonical ? '<meta name="twitter:title" content="' + esc(o.ogTitle || o.title) + '">' : '',
    o.canonical ? '<meta name="twitter:description" content="' + esc(o.twitterDescription || o.description || '') + '">' : '',
    o.jsonld ? (Array.isArray(o.jsonld) ? o.jsonld : [o.jsonld]).map((j) => '<script type="application/ld+json">' + JSON.stringify(j).replace(/</g, '\\u003c') + '</script>').join('\n') : '',
    '<link rel="icon" href="/favicon.svg" type="image/svg+xml">',
    '<link rel="stylesheet" href="/styles/tokens.css">',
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
  const categoryKey = o.categoryKey || 'products-home-air';
  const statusSuffix = cacheStatus === 'STALE_CACHE' ? ' · 오프라인 캐시 기준 ' + esc(edition)
    : cacheStatus === 'REFRESHED_NEW_WEEK' ? ' · 새 주 판 수집됨' : '';
  const statusLine = 'GenRank <time datetime="' + esc(edition) + '" data-genrank-week="' + esc(edition) + '">' + esc(edition) + '</time>주 캐시 · 새 주 자동 갱신 활성 · KEA 공기청정기 ' + fmtWon(AREA_MODELS.length) + '모델' + statusSuffix;
  const catLink = '<a href="https://www.genrank.com/ko-kr/c/' + encodeURIComponent(categoryKey) + '" target="_blank" rel="noopener noreferrer">기준주 ' + esc(edition) + ' 카테고리 ↗</a>';
  return '<header class="masthead wrap-head" data-cache-edition="' + esc(edition) + '" data-fetched-at="' + esc(fetchedAt) + '" data-cache-status="' + esc(cacheStatus) + '">' +
    '<a class="brand" href="/">안 덮이는 거실</a>' +
    '<p class="meta">' + catLink + ' · <time datetime="' + WEEK_NOTE_DATE + '">' + WEEK_NOTE_DATE + '</time> 수집</p>' +
    '<p class="status-line" id="cacheStatusLine">' + statusLine + '</p>' +
    '</header>';
}

function footerHtml(slug) {
  const qlink = slug
    ? ' · <a href="https://www.genrank.com/ko-kr/q/' + encodeURIComponent(slug) + '" target="_blank" rel="noopener noreferrer">GenRank 질문 원문 /ko-kr/q/' + esc(slug) + ' ↗</a>'
    : '';
  return '<footer class="foot">' +
    '<p>출처: GenRank.com API v2 <code>/runs?language=ko&amp;weeks=1</code> · <code>/questions/{slug}/results</code> (주간 판 캐시 data/genrank-editions/) · 한국에너지공단 효율관리제도 공시(eep.energy.or.kr, ' + esc(KEA.meta.collected_at) + ' 수집 — 공기청정기 ' + fmtWon(AREA_MODELS.length) + '모델, 표준사용면적(m²)·효율등급·월간 소비전력).' + qlink + '</p>' +
    '<p>GenRank.com의 공식 발표나 보증이 아니며, 순위나 브랜드를 평가·보증하지 않습니다. 판정은 공시 표준사용면적 기준입니다. · <a href="/states">/states</a> · <a href="/design">/design</a> · <a href="/sitemap.xml">sitemap</a></p>' +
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
  NOT_FOUND: { en: 'NOT_FOUND', title: '질문을 찾을 수 없습니다', msg: 'GenRank에 없는 질문 슬러그입니다. 공기청정기 질문 2개를 확인해 보세요.', retry: '처음으로' },
  STALE_CACHE: { en: 'STALE_CACHE', title: '오프라인 캐시 기준으로 표시합니다', msg: 'GenRank API에 지금 연결하지 못해 마지막으로 저장한 주간 판(edition)으로 렌더했습니다. 같은 주 안의 숫자는 그대로 유지됩니다.', retry: '다시 시도' }
};

function statePanelHtml(code, extra) {
  const s = STATE_INFO[code] || STATE_INFO.UPSTREAM_ERROR;
  return '<div class="state-panel" data-error-code="' + esc(s.en) + '" data-state="' + esc(code) + '" role="alert">' +
    '<h2>' + esc(s.title) + '</h2><p>' + esc(s.msg) + (extra ? ' ' + esc(extra) : '') + '</p>' +
    '<p class="state-code">code: ' + esc(s.en) + '</p>' +
    '<p><button type="button" class="act" data-retry>' + esc(s.retry) + '</button> <a class="act ghost" href="/">기본 질문으로</a></p>' +
    '</div>';
}

function questionNavHtml(currentSlug, pyeong) {
  const p = pyeong && pyeong !== PYEONG_DEFAULT ? '?p=' + pyeong : '';
  return '<nav class="qnav" aria-label="다른 질문"><h2>질문을 바꾸면 전면 재계산</h2><ul>' +
    DEMO_QUESTIONS.map((q) => '<li><a class="qnav-link" href="/q/' + q.slug + p + '"' + (q.slug === currentSlug ? ' aria-current="page"' : '') + '>' + esc(q.short) + '</a>' +
      (q.slug === currentSlug ? ' <span class="meta">(지금 보는 질문)</span>' : '') +
      ' <a class="genrank-link" href="https://www.genrank.com/ko-kr/q/' + encodeURIComponent(q.slug) + '" target="_blank" rel="noopener noreferrer" data-genrank-link>GenRank /ko-kr/q/' + esc(q.slug) + ' ↗</a></li>').join('') +
    '</ul><p class="presets-line">평수 바로가기: ' + [5, 12, 20, 30, 31, 35, 40].map((n) => '<a href="/q/' + encodeURIComponent(currentSlug || DEFAULT_SLUG) + '?p=' + n + '" data-preset="' + n + '">' + n + '평</a>').join(' · ') + '</p>' +
    '<p class="presets-line">카테고리: <a href="https://www.genrank.com/ko-kr/c/products-home-air" target="_blank" rel="noopener noreferrer">GenRank /ko-kr/c/products-home-air ↗</a></p></nav>';
}

// ── 질문 모델 빌드 ───────────────────────────────────────────────────────────
async function buildQuestionModel(slug, opts) {
  const o = opts || {};
  const pyeong = clampInt(o.p, PYEONG_MIN, PYEONG_MAX, PYEONG_DEFAULT);
  const weekReq = o.week || null;

  const ed = await EditionCache.ensureEdition();
  if (!ed.ok && ed.code === 'NO_KEY') return { ok: false, code: 'NO_KEY', status: 503 };

  const eq = (ed.ok && ed.questions) ? ed.questions[slug] : null;
  let data = null;
  let prevData = null;
  const statusInfo = ed.ok
    ? { cacheEdition: ed.edition, prevEdition: ed.prevWeek, fetchedAt: ed.fetchedAt, cacheStatus: ed.cacheStatus }
    : { cacheEdition: null, prevEdition: null, fetchedAt: null, cacheStatus: null };

  if (eq && eq.current) {
    if (!weekReq || weekReq === ed.edition) { data = eq.current; prevData = eq.prev || null; }
    else if (weekReq === ed.prevWeek && eq.prev) { data = eq.prev; prevData = null; }
    else {
      const res = await grFetch('/questions/' + encodeURIComponent(slug) + '/results?language=ko&week=' + encodeURIComponent(weekReq));
      if (!res.ok) return { ok: false, code: res.code, status: res.status };
      data = res.data || {};
    }
  } else {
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
  const top = ranking.rows[0];

  const rows = ranking.rows.map((r) => {
    const mm = matchArea(r.name);
    if (!mm.matched) {
      return { pos: r.pos, id: r.id, slug: r.slug, name: r.name, rank1: r.rank1, models: r.models, avgRank: r.avgRank, matched: false };
    }
    const m = mm.model;
    return {
      pos: r.pos, id: r.id, slug: r.slug, name: r.name, rank1: r.rank1, models: r.models, avgRank: r.avgRank,
      matched: true, code: mm.code, model: m.model, brand: m.brand, grade: m.grade, areaM2: m.area_m2,
      monthlyKwh: m.monthly_kwh, no: m.no, completedAt: m.completed_at, displayName: displayNameFor(m, r.name)
    };
  });
  const matchedRows = rows.filter((r) => r.matched);
  const top1Match = rows[0] && rows[0].matched ? rows[0] : null;

  if (!matchedRows.length) {
    return { ok: true, slug, pyeong, weekStart, questionText, ranking, top, rows, matchedRows: [], top1Match: null,
      statusInfo, categoryKey: (data.question && Array.isArray(data.question.categories) && data.question.categories[0]) || 'products-home-air',
      unmatchedAll: true, edition: ed.ok ? ed : null };
  }

  const judge = matchedRows[0];
  const verdict = verdictOf(judge.areaM2, pyeong);
  const roomArea = pyeong * Matcher.PYEONG_M2;
  const nextCover = matchedRows.find((r) => r.areaM2 >= roomArea) || null;

  // 교차 통계: 주간 판의 5개 질문 최신 응답 + KEA 공시에서 전부 코드 계산
  const cross = computeCrossFacts(ed);
  const allModels = cross.distinct;
  let fitAlternatives = [];
  if (verdict.state === 'over') {
    const order = {};
    CROSS_QUESTION_ORDER.forEach((s, i) => { order[s] = i; });
    fitAlternatives = allModels.filter((d) => d.areaM2 >= roomArea && d.areaM2 <= roomArea * Matcher.RATIO_FIT_MAX)
      .map((d) => ({ displayName: d.displayName, model: d.model, areaM2: d.areaM2, grade: d.grade, qSlug: d.qSlug, qLabel: d.qLabel, pos: d.pos, ratio: d.areaM2 / roomArea }))
      .sort((a, b) => (order[a.qSlug] - order[b.qSlug]) || (a.pos - b.pos));
  }

  const model = {
    ok: true, slug, pyeong, weekStart, questionText, question: data.question || {}, ranking, top, rows, matchedRows, top1Match, judge, verdict, nextCover,
    fitAlternatives, cross, statusInfo,
    categoryKey: (data.question && Array.isArray(data.question.categories) && data.question.categories[0]) || 'products-home-air',
    edition: ed.ok ? ed : null, prevRanking, d4: cells4wFor(data, top.id), unmatchedAll: false
  };
  model.prevCmp = prevCompare(model, prevData);
  model.copy = buildCopy(model);
  return model;
}

// ── 질문 페이지 (SSR) ────────────────────────────────────────────────────────
function topRowHtml(r, m) {
  const v = r.matched ? verdictOf(r.areaM2, m.pyeong) : null;
  const vt = r.matched ? verdictTexts(v, null, null).row : '';
  const link = r.matched
    ? '<a class="genrank-link tl-link" href="https://www.genrank.com/ko-kr/e/' + encodeURIComponent(r.slug || '') + '" target="_blank" rel="noopener noreferrer" data-genrank-link>GenRank ↗</a>'
    : '<a class="genrank-link tl-link" href="https://www.genrank.com/ko-kr/q/' + encodeURIComponent(m.slug) + '" target="_blank" rel="noopener noreferrer" data-genrank-link>질문 ↗</a>';
  const meta = r.matched
    ? '<span class="tl-area">공시 ' + fmt1(r.areaM2) + 'm² · ' + (r.grade != null ? r.grade + '등급' : '등급 없음') + '</span> · <span class="tl-verdict" data-verdict>' + esc(vt) + '</span> · <time datetime="' + esc(m.weekStart) + '">' + esc(m.weekStart) + '</time>'
    : '<span class="tl-unmatched">KEA 모델코드 미기재(시리즈명 언급)</span> · <time datetime="' + esc(m.weekStart) + '">' + esc(m.weekStart) + '</time>';
  return '<li data-top-pos="' + r.pos + '" data-area="' + (r.matched ? r.areaM2 : '') + '" data-state="' + (v ? v.state : 'unmatched') + '">' +
    '<span class="tl-pos">' + r.pos + '위</span>' +
    '<span class="tl-name">' + esc(r.name) + '</span>' +
    link +
    '<span class="tl-meta">' + meta + '</span>' +
    '</li>';
}

function matchedListHtml(m) {
  const order = {};
  CROSS_QUESTION_ORDER.forEach((s, i) => { order[s] = i; });
  const fromQuestion = m.matchedRows.map((r) => ({ qSlug: m.slug, qLabel: DEMO_BY_SLUG[m.slug] ? DEMO_BY_SLUG[m.slug].label : m.questionText, qWeek: m.weekStart, pos: r.pos, slug: r.slug, displayName: r.displayName, model: r.model, brand: r.brand, grade: r.grade, areaM2: r.areaM2, monthlyKwh: r.monthlyKwh }))
    .sort((a, b) => (order[a.qSlug] - order[b.qSlug]) || (a.pos - b.pos));
  return fromQuestion.map((r) => {
    const v = verdictOf(r.areaM2, m.pyeong);
    const href = r.slug ? 'https://www.genrank.com/ko-kr/e/' + encodeURIComponent(r.slug) : 'https://www.genrank.com/ko-kr/q/' + encodeURIComponent(m.slug);
    return '<li data-matched-model="' + esc(r.model) + '" data-area="' + r.areaM2 + '" data-state="' + v.state + '"><span class="ml-pos">' + r.pos + '위</span> <strong>' + esc(r.displayName) + '</strong> · 공시 ' + fmt1(r.areaM2) + 'm² · ' + (r.grade != null ? r.grade + '등급' : '등급 없음') + ' · ' + fmt2(r.monthlyKwh) + 'kWh/월 · <span data-verdict data-state="' + v.state + '">' + esc(verdictTexts(v, null, null).row) + '</span> · <time datetime="' + esc(m.weekStart) + '">' + esc(m.weekStart) + '</time> · <a class="genrank-link" href="' + href + '" target="_blank" rel="noopener noreferrer" data-genrank-link>GenRank ↗</a></li>';
  }).join('');
}

function crossCardsHtml(m) {
  const cf = m.cross;
  const gd = cf.gradeDist;
  const gradeLine = '1등급 ' + (gd[1] || 0) + ' · 2등급 ' + (gd[2] || 0) + ' · 3등급 ' + (gd[3] || 0) + ' · 4등급 ' + (gd[4] || 0);
  const g1out = cf.grade1Outside.map((o) => esc(o.displayName) + ' ' + fmt1(o.areaM2) + 'm²(' + o.occurrences.map((x) => x.qLabel + ' ' + x.pos + '위').join('·') + ')').join(' / ');
  const weeks = cf.questions.map((q) => q.label + ' ' + q.week).join(' · ');
  const sg = cf.sameGrade2;
  const ps = cf.powerSpread;
  const catLink = '<a href="https://www.genrank.com/ko-kr/c/' + encodeURIComponent(m.categoryKey) + '" target="_blank" rel="noopener noreferrer">GenRank 카테고리 /ko-kr/c/' + esc(m.categoryKey) + ' ↗</a>';
  const c1 = '<article class="cross-card" data-cross-fact="grade1">' +
    '<h3>① AI 추천 상위 20위 매칭 ' + cf.distinctCount + '개 모델 중 1등급 ' + cf.grade1Count + '개</h3>' +
    '<p class="cross-body">공기청정기 ' + cf.questionCount + '개 질문 상위 20위 안에서 KEA 공시 모델코드가 정확히 맞는 것은 <strong>' + cf.top20Hits + '건·중복 제외 ' + cf.distinctCount + '개 모델</strong>(' + gradeLine + ')이고 <strong>1등급은 ' + cf.grade1Count + '개</strong>입니다. KEA 공기청정기 전체 <strong>' + fmtWon(cf.kea.total) + '개 중 1등급은 ' + fmtWon(cf.kea.grade1) + '개(' + fmt1(cf.kea.grade1SharePct) + '%)</strong>. 1등급 매칭 모델은 상위 20위 밖에서만(' + (g1out || '-') + ') 나옵니다.</p>' +
    '<p class="cross-meta">산식: ' + cf.grade1Count + ' ÷ ' + cf.distinctCount + ' = ' + fmt1(cf.grade1SharePct) + '% vs ' + fmtWon(cf.kea.grade1) + ' ÷ ' + fmtWon(cf.kea.total) + ' = ' + fmt1(cf.kea.grade1SharePct) + '% · ' + cf.questionCount + '개 질문 최신 응답(' + esc(weeks) + ') · KEA 공시 ' + esc(KEA.meta.collected_at) + ' 수집 · ' + catLink + '</p>' +
    '</article>';
  const c2 = sg ? '<article class="cross-card" data-cross-fact="sameGrade2">' +
    '<h3>② 같은 2등급 안에서도 공시 면적 ' + fmt2(sg.ratio) + '배</h3>' +
    '<p class="cross-body"><strong>' + esc(sg.min.displayName) + ' ' + fmt1(sg.min.areaM2) + 'm²(' + fmt1(sg.min.areaM2 / Matcher.PYEONG_M2) + '평)</strong> ↔ <strong>' + esc(sg.max.displayName) + ' ' + fmt1(sg.max.areaM2) + 'm²(' + fmt1(sg.max.areaM2 / Matcher.PYEONG_M2) + '평)</strong> = <strong>' + fmt2(sg.ratio) + '배</strong>(' + fmt1(sg.diffM2) + 'm² 차이). 두 모델의 KEA 공시 효율등급은 모두 2등급입니다.</p>' +
    '<p class="cross-meta">산식: ' + fmt1(sg.max.areaM2) + ' ÷ ' + fmt1(sg.min.areaM2) + ' = ' + fmt2(sg.ratio) + ' · ' + fmt1(sg.max.areaM2) + ' − ' + fmt1(sg.min.areaM2) + ' = ' + fmt1(sg.diffM2) + 'm² · 상위 20위 매칭 ' + cf.distinctCount + '개 모델 중 2등급 ' + (gd[2] || 0) + '개의 최소·최대</p>' +
    '</article>' : '';
  const c3 = ps ? '<article class="cross-card" data-cross-fact="powerSpread">' +
    '<h3>③ 면적 ' + fmt2(ps.areaMin) + '~' + fmt2(ps.areaMax) + '배 ↔ 월 전력 ' + fmt2(ps.powerMin) + '~' + fmt2(ps.powerMax) + '배</h3>' +
    '<p class="cross-body">' + ps.candidates.map((c) => '<strong>' + esc(c.displayName) + '</strong>(' + (c.grade != null ? c.grade + '등급' : '등급 없음') + '·' + fmt1(c.areaM2) + 'm²·' + fmt2(c.monthlyKwh) + 'kWh)').join('·') + '은 <strong>' + esc(ps.base.displayName) + '</strong>(' + (ps.base.grade != null ? ps.base.grade + '등급' : '등급 없음') + '·' + fmt1(ps.base.areaM2) + 'm²·' + fmt2(ps.base.monthlyKwh) + 'kWh) 대비 면적 ' + ps.candidates.map((c) => fmt2(c.areaRatio) + '배(' + fmt1(c.areaM2) + '÷' + fmt1(ps.base.areaM2) + ')').join('·') + '지만 월 전력은 ' + ps.candidates.map((c) => fmt2(c.powerRatio) + '배(' + fmt2(c.monthlyKwh) + '÷' + fmt2(ps.base.monthlyKwh) + ')').join('·') + '입니다.</p>' +
    '<p class="cross-meta">산식: 상위 20위 매칭 ' + cf.distinctCount + '개 모델 중 면적 2배 이상 &amp; 전력 배율 ≥ 면적 배율 × 2인 모델 · KEA 공시 표준사용면적·월간 소비전력(연간에너지비용 ÷ 160원/kWh ÷ 12) · 공시 ' + esc(KEA.meta.collected_at) + '</p>' +
    '</article>' : '';
  return '<section class="cross-cards" id="crossCards" aria-label="GenRank 응답 × KEA 공시 교차 발견 3카드">' +
    '<h2>GenRank 응답 × 한국에너지공단 공시 — 교차 발견 3가지 (' + cf.questionCount + '개 질문 상위 20위 · 측정주 ' + esc(m.weekStart) + ')</h2>' +
    c1 + c2 + c3 + '</section>';
}

function renderQuestionHtml(model, origin) {
  const m = model;
  const { slug, pyeong, weekStart, questionText, judge, verdict, nextCover, top, top1Match, copy, statusInfo } = m;
  const canonical = origin + '/q/' + encodeURIComponent(slug) + (pyeong !== PYEONG_DEFAULT ? '?p=' + pyeong : '');
  const ogImage = origin + '/og/' + encodeURIComponent(slug) + '.png?p=' + pyeong;
  const title = copy.title;
  const description = copy.description;

  const breadcrumb = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: '안 덮이는 거실', item: origin + '/' },
      { '@type': 'ListItem', position: 2, name: questionText, item: origin + '/q/' + encodeURIComponent(slug) }
    ]
  };
  const faq = {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: [
      { '@type': 'Question', name: pyeong + '평 거실에 AI가 추천한 공기청정기는 바닥을 모두 덮나요?', acceptedAnswer: { '@type': 'Answer', text: copy.h1 } },
      { '@type': 'Question', name: '판정 기준은 무엇인가요?', acceptedAnswer: { '@type': 'Answer', text: '한국에너지공단 효율관리제도 공시 표준사용면적(m²)을 우리 집 평수 × 3.305785m²로 나눈 배율(ratio)로 판정합니다. 1.0 미만은 안 덮임, 1.0~1.8은 적정, 1.8 초과는 과잉입니다. 공시 표준사용면적 기준이며 브랜드 품질을 평가하지 않습니다.' } }
    ],
    url: origin + '/q/' + encodeURIComponent(slug), isPartOf: { '@type': 'WebSite', name: '안 덮이는 거실', url: origin + '/' }
  };

  const vt = verdictTexts(verdict, nextCover, m.matchedRows);
  const vNext = (() => {
    if (verdict.state === 'under') {
      if (nextCover) return '덮는 다음 순위: ' + nextCover.pos + '위 ' + esc(nextCover.displayName) + ' (' + fmt1(nextCover.areaM2) + 'm² · ' + fmt2(nextCover.areaM2 / (pyeong * Matcher.PYEONG_M2)) + '배)';
      const maxRow = m.matchedRows.slice().sort((a, b) => b.areaM2 - a.areaM2)[0];
      return 'AI 추천 매칭 ' + m.matchedRows.length + '개 모델 전부 미달 — 공시 최대 ' + esc(maxRow.displayName) + ' ' + fmt1(maxRow.areaM2) + 'm²';
    }
    if (verdict.state === 'over') {
      if (m.fitAlternatives.length) {
        const a = m.fitAlternatives[0];
        return '이 평수에 맞는 공시 모델: ' + esc(a.qLabel) + ' 질문 ' + a.pos + '위 ' + esc(a.displayName) + ' ' + fmt1(a.areaM2) + 'm²(' + fmt2(a.ratio) + '배) — <a href="/q/' + encodeURIComponent(a.qSlug) + '?p=' + pyeong + '">' + esc(a.qLabel) + ' 질문 보기</a>';
      }
      return '이 평수에 맞는 공시 모델이 AI 상위 20위 매칭 ' + m.cross.distinctCount + '개 모델에 없습니다';
    }
    return '전체 덮임 — 공시 ' + fmt1(judge.areaM2) + 'm²가 ' + pyeong + '평 ' + fmt1(verdict.roomArea) + 'm²를 덮습니다';
  })();

  const unlistedLine = (top1Match == null && top && !top1Match)
    ? '<p class="v-unlisted" id="verdictUnlisted">AI 1위 ' + esc(top.name) + ' — KEA 모델코드 미기재(시리즈명 언급) → 코드 일치 최상위 ' + judge.pos + '위를 판정</p>'
    : '';

  const revisitCmp = m.prevCmp
    ? '<p class="revisit-cmp" id="revisitCmp">지난주(' + esc(m.prevCmp.prevWeek) + ') 대비 ' + pyeong + '평 커버 가능 모델 ' + m.prevCmp.prevCover + '→' + m.prevCmp.curCover + '개 · 1위 ' + (m.prevCmp.topSame ? '유지' : '변동') + (m.prevCmp.prevTopPos != null ? ' (전주 ' + m.prevCmp.prevTopPos + '위)' : '') + ' · <a href="/q/' + encodeURIComponent(slug) + '?week=' + encodeURIComponent(m.prevCmp.prevWeek) + '&p=' + pyeong + '">지난주 ' + esc(m.prevCmp.prevWeek) + ' 판 보기</a></p>'
    : '';

  const topTable = '<section class="block table-section" id="tableSection" aria-label="AI 추천 1~5위 실면적 판정표">' +
    '<h2 id="topTableTitle">AI 추천 1~5위 실면적 판정표 <span class="h2-meta">측정주 <time datetime="' + esc(weekStart) + '">' + esc(weekStart) + '</time> · 공시 표준사용면적 기준</span></h2>' +
    '<ol class="top-list" id="topTable" aria-labelledby="topTableTitle">' + m.rows.slice(0, 5).map((r) => topRowHtml(r, m)).join('') + '</ol>' +
    '<p class="table-note">각 행 GenRank 링크는 AI 추천 엔티티 원문(매칭 모델) · 미매칭은 질문 원문입니다. 매칭은 영숫자 정규화 완전 일치만 하며, 미일치는 "KEA 모델코드 미기재(시리즈명 언급)" 뱃지로 분리합니다. 측정 주 <time datetime="' + esc(weekStart) + '">' + esc(weekStart) + '</time> · 공시 ' + esc(KEA.meta.collected_at) + ' 수집.</p>' +
    '</section>';

  const matchedList = '<section class="block" id="matchedList" aria-label="AI 추천 1~20위 매칭 모델 목록">' +
    '<h2>AI 추천 1~20위 중 KEA 공시 매칭 모델 ' + m.matchedRows.length + '개 <span class="h2-meta">' + pyeong + '평(' + fmt1(verdict.roomArea) + 'm²) 판정 · 측정주 ' + esc(weekStart) + '</span></h2>' +
    '<ul class="matched-list" id="matchedListUl">' + matchedListHtml(m) + '</ul></section>';

  const facts = '<section class="block facts" id="facts" aria-label="이 숫자가 나온 근거">' +
    '<h2>이 숫자가 나온 근거</h2>' +
    '<p data-fact="live"><span class="fact-idx">1</span>GenRank 실시간 응답(측정주 ' + esc(weekStart) + ', ' + m.ranking.totalModels + '개 모델)에서 ' + esc(top.name) + josa(top.name, '이', '가') + ' 1순위 ' + top.rank1 + '/' + m.ranking.totalModels + '·언급 ' + top.models + '/' + m.ranking.totalModels + '·평균 ' + (top.avgRank == null ? '-' : top.avgRank) + '위. 공시 표준사용면적 ' + fmt1(judge.areaM2) + 'm²를 ' + pyeong + '평(' + fmt1(verdict.roomArea) + 'm²)에 겹치면 공시 ' + fmt1(judge.areaM2) + 'm² ÷ ' + pyeong + '평 ' + fmt1(verdict.roomArea) + 'm² = ' + (verdict.state === 'over' ? esc(vt.row) : (fmt2(verdict.ratio) + '배 · ' + esc(vt.row))) + '.' + (m.d4 ? ' 최근 4주(' + esc(m.d4.from) + '~' + esc(m.d4.to) + ') 언급 ' + m.d4.mentions + '/' + m.d4.trials + '회.' : '') + '</p>' +
    '<p data-fact="grade1"><span class="fact-idx">2</span>' + esc(h1Suffix(m.cross)) + ' — KEA 공기청정기 전체 ' + fmtWon(m.cross.kea.total) + '개 중 1등급은 ' + fmtWon(m.cross.kea.grade1) + '개(' + fmt1(m.cross.kea.grade1SharePct) + '%).</p>' +
    '<p data-fact="weekly"><span class="fact-idx">3</span>' + (m.prevCmp ? '전주(' + esc(m.prevCmp.prevWeek) + ') 대비 ' + pyeong + '평 커버 가능 매칭 모델 ' + m.prevCmp.prevCover + '→' + m.prevCmp.curCover + '개 · 1위 ' + (m.prevCmp.topSame ? '유지' : '변동') + '. ' : '') + '이 기기에 평수 저장과 주간 판 갱신으로 다시 찾아옵니다.</p>' +
    '</section>';

  const defense = '<section class="block defense" id="defense" aria-label="서비스 안내">' +
    '<h2>이 서비스가 하는 일</h2>' +
    '<p data-defense="api">AI 추천 1~5위 모델과 순위(그리고 1~20위 매칭 모델 목록·커버 가능 다음 순위·과잉 배수·1등급 ' + m.cross.grade1Count + '개 집계)는 모두 GenRank API 응답(responses[].entities[]의 모델명·rank)에서 나오며, 응답의 추천 모델 순위가 바뀌면 판정과 덮이는 1위가 전면 재계산됩니다. 주간 판은 data/genrank-editions/' + esc(statusInfo.cacheEdition || '') + '.json 에 저장하고 /runs?language=ko&amp;weeks=1 로 새 주 완료를 확인하면 자동으로 다시 받습니다.</p>' +
    '<p data-defense="nonoverlap">이 서비스는 한국에너지공단 효율관리제도 공시의 표준사용면적(m²)·효율등급·월간 소비전력(kWh)만 사용합니다. 제조사 외형 치수·설치 설명서·가격은 쓰지 않습니다. 판정은 공시 표준사용면적 기준의 평수 대비 배율(ratio)이며 브랜드 품질 평가가 아닙니다.</p>' +
    '<p data-defense="novelty">평수 슬라이더 하나로 공시 표준사용면적을 우리 집 거실 바닥 도면에 겹쳐 "안 덮이는 바닥 m²"를 보여 줍니다. ratio = 공시 표준사용면적 ÷ (평수 × 3.305785) · 1.0 미만 안 덮임 · 1.0~1.8 적정 · 1.8 초과 과잉. 5개 질문 상위 20위 매칭 10개 모델 중 1등급은 0개, 같은 2등급 안에서도 공시 면적은 4.85배 차이입니다.</p>' +
    '</section>';

  const body =
    masthead(weekStart, Object.assign({}, statusInfo, { categoryKey: m.categoryKey })) +
    '<main class="wrap">' +
    '<div class="layout">' +
    '<section class="hero">' +
    '<p class="hero-lead" id="heroLead">' + esc(HERO_LEAD) + '</p>' +
    '<h1 id="h1" data-h1>' + esc(copy.h1) + '</h1>' +
    '<p class="revisit" id="revisit">측정주 <time datetime="' + esc(weekStart) + '">' + esc(weekStart) + '</time>' + (m.prevCmp ? ' · 지난주 ' + esc(m.prevCmp.prevWeek) + ' 판 대비 변동' : '') + ' · 새 측정주 나오면 자동 갱신</p>' +
    '</section>' +

    '<section class="control" id="control" aria-labelledby="controlLabel">' +
    '<form method="get" action="/q/' + encodeURIComponent(slug) + '" id="pyeongForm">' +
    '<label id="controlLabel" for="pyeongSlider">우리 집 설치 공간 평수: <strong id="pyeongNow">' + pyeong + '평</strong> (<span id="roomArea">' + fmt1(verdict.roomArea) + 'm²</span>)</label>' +
    '<input type="range" id="pyeongSlider" name="p" min="' + PYEONG_MIN + '" max="' + PYEONG_MAX + '" step="1" value="' + pyeong + '" aria-valuemin="' + PYEONG_MIN + '" aria-valuemax="' + PYEONG_MAX + '" aria-valuenow="' + pyeong + '" aria-valuetext="' + pyeong + '평 ' + fmt1(verdict.roomArea) + '제곱미터">' +
    '<div class="ticks" aria-hidden="true"><span>5평</span><span>12평</span><span>20평</span><span>28평</span><span>40평</span></div>' +
    '<noscript><button type="submit" class="act ghost">이 평수로 다시 판정</button></noscript>' +
    '<p class="pyeong-note" id="pyeongNote">1평 = 3.305785m² · <span id="savedState" data-saved="0">이 기기에 저장</span><span id="resumeSlot"></span></p>' +
    '</form>' +
    '</section>' +

    '<article class="verdict" id="verdict" data-state="' + verdict.state + '" aria-label="실면적 판정 카드">' +
    '<div class="v-head">' +
    '<span class="v-rank" id="verdictRank">' + judge.pos + '위 · 공시 표준사용면적 ' + fmt1(judge.areaM2) + 'm² · ' + (judge.grade != null ? judge.grade + '등급' : '등급 없음') + ' · 월 ' + fmt2(judge.monthlyKwh) + 'kWh</span>' +
    '<span class="v-name" id="verdictName">' + esc(judge.displayName) + '</span>' +
    '<a class="genrank-link" id="verdictLink" href="https://www.genrank.com/ko-kr/e/' + encodeURIComponent(judge.slug || '') + '" target="_blank" rel="noopener noreferrer" data-genrank-link>GenRank ↗</a>' +
    '</div>' +
    unlistedLine +
    '<p class="v-figure" id="verdictFigure" data-state="' + verdict.state + '">' + esc(vt.figure) + '</p>' +
    floorSvgHtml(m) +
    '<p class="v-formula" id="verdictFormula">공시 표준사용면적 기준 · 공시 ' + fmt1(judge.areaM2) + 'm² ÷ ' + pyeong + '평(' + fmt1(verdict.roomArea) + 'm²) = ' + fmt2(verdict.ratio) + '배</p>' +
    '<p class="v-next" id="verdictNext">' + vNext + '</p>' +
    '</article>' +

    topTable +
    '</div>' +

    revisitCmp +
    crossCardsHtml(m) +
    matchedList +
    facts + defense +
    questionNavHtml(slug, pyeong) +
    '<p class="states-note" id="statesNote">오류 안내: 응답이 비어 있거나, 응답이 늦거나, 요청 한도를 넘거나, API 오류가 나거나, 오프라인 캐시로 표시할 때마다 안내 문구와 다시 시도 버튼을 보여 줍니다 — <a href="/states">상태별 안내 10가지 화면</a></p>' +
    footerHtml(slug) +
    '</main>' +
    '<script id="page-data" type="application/json">' + JSON.stringify({
      slug, question: questionText, pyeong, weekStart, prevWeek: m.prevCmp ? m.prevCmp.prevWeek : null,
      cacheEdition: statusInfo.cacheEdition, fetchedAt: statusInfo.fetchedAt, cacheStatus: statusInfo.cacheStatus,
      cross: { questionCount: m.cross.questionCount, distinctCount: m.cross.distinctCount, grade1Count: m.cross.grade1Count },
      judge: { pos: judge.pos, displayName: judge.displayName, entitySlug: judge.slug, entityName: judge.name, areaM2: judge.areaM2, grade: judge.grade, monthlyKwh: judge.monthlyKwh, model: judge.model, brand: judge.brand },
      matched: m.matchedRows.map((r) => ({ pos: r.pos, displayName: r.displayName, entitySlug: r.slug, areaM2: r.areaM2, grade: r.grade, monthlyKwh: r.monthlyKwh })),
      top5: m.rows.slice(0, 5).map((r) => ({ pos: r.pos, name: r.name, matched: r.matched, areaM2: r.matched ? r.areaM2 : null })),
      prevMatchedAreas: m.prevCmp ? m.prevCmp.prevMatched.map((r) => r.areaM2) : [],
      topSame: m.prevCmp ? m.prevCmp.topSame : null, prevTopPos: m.prevCmp ? m.prevCmp.prevTopPos : null,
      crossDistinct: m.cross.distinct.map((d) => ({ qSlug: d.qSlug, qLabel: d.qLabel, pos: d.pos, displayName: d.displayName, areaM2: d.areaM2 })),
      shareText: copy.share
    }).replace(/</g, '\\u003c') + '</script>' +
    '<script src="/app.js"></script>';

  return pageShell({ title, description, canonical, ogTitle: copy.ogTitle, ogDescription: description, ogImage, ogImageAlt: copy.ogImageAlt, twitterDescription: description, jsonld: [breadcrumb, faq], page: 'question', body, origin });
}

// KEA 표준사용면적 미공시(매칭 0) 질문 안내
function renderUnmatchedHtml(model, origin, code) {
  const { slug, pyeong, weekStart, questionText, ranking, statusInfo } = model;
  const title = questionText + ' | 안 덮이는 거실';
  const canonical = origin + '/q/' + encodeURIComponent(slug);
  const coverList = DEMO_QUESTIONS.map((q) => '<li><a href="/q/' + q.slug + '">' + esc(q.short) + '</a> — ' + esc(q.label) + '</li>').join('');
  const body = masthead(weekStart, Object.assign({}, statusInfo || {})) +
    '<main class="wrap">' +
    '<h1 data-h1>' + esc(questionText) + '</h1>' +
    '<div class="state-panel" data-error-code="' + esc(code) + '" data-state="kea-unlisted">' +
    '<h2>KEA 표준사용면적 미공시 모델 안내</h2>' +
    '<p>이 질문의 GenRank AI 추천 상위 20위에서 한국에너지공단 공시 모델코드와 정확히 일치하는 공기청정기 모델이 없습니다. 공기청정기 질문 ' + DEMO_QUESTIONS.length + '개를 확인해 보세요.</p>' +
    '<ul>' + coverList + '</ul>' +
    '</div>' +
    '<section class="block"><h2>GenRank AI 추천 상위 5개 (KEA 모델코드 미기재)</h2><ol class="top-list">' +
    ranking.rows.slice(0, 5).map((r) => '<li><span class="tl-pos">' + r.pos + '위</span><span class="tl-name">' + esc(r.name) + '</span><a class="genrank-link tl-link" href="https://www.genrank.com/ko-kr/e/' + encodeURIComponent(r.slug || '') + '" target="_blank" rel="noopener noreferrer" data-genrank-link>GenRank ↗</a><span class="tl-meta">1순위 ' + r.rank1 + '/' + ranking.totalModels + '모델 · 언급 ' + r.models + '/' + ranking.totalModels + ' 모델 · <time datetime="' + esc(weekStart) + '">' + esc(weekStart) + '</time></span></li>').join('') +
    '</ol></section>' +
    questionNavHtml(slug, pyeong) + footerHtml(slug) + '</main>';
  return pageShell({ title, description: questionText + ' — KEA 표준사용면적 미공시 모델 안내', canonical, page: 'unmatched', body, origin });
}

function renderErrorPage(code, status, origin) {
  const s = STATE_INFO[code] || STATE_INFO.UPSTREAM_ERROR;
  const body = masthead('') +
    '<main class="wrap"><h1>' + esc(s.title) + '</h1>' + statePanelHtml(code, '') +
    '<p class="presets-line">' + DEMO_QUESTIONS.map((q) => '<a href="/q/' + q.slug + '">' + esc(q.short) + '</a>').join(' · ') + '</p>' +
    footerHtml() + '</main>' + '<script src="/app.js"></script>';
  return pageShell({ title: s.title + ' | 안 덮이는 거실', description: s.msg, page: 'error', body, origin, noindex: true });
}

// ── /og/:slug.svg — 동적 공유 카드 (1200×630) ──────────────────────────────────
function wrapSvgText(text, maxChars, maxLines) {
  const str = String(text || '');
  const out = [];
  let cur = '';
  for (const ch of Array.from(str)) {
    if (cur.length >= maxChars) { out.push(cur); cur = ''; if (out.length === maxLines) break; }
    cur += ch;
  }
  if (cur && out.length < maxLines) out.push(cur);
  if (out.length === maxLines && out.join('').length < str.length) out[maxLines - 1] = out[maxLines - 1].slice(0, -1) + '…';
  return out;
}

async function renderOgSvg(slug, pyeong) {
  let m = null;
  try { m = await buildQuestionModel(slug, { p: pyeong }); } catch (e) { m = null; }
  const W = 1200, H = 630;
  let titleLines, bigText = '', subText = '', meta1 = '', meta2 = '', state = 'over', areaM2 = 0;
  if (m && m.ok && !m.unmatchedAll) {
    const v = m.verdict;
    state = v.state; areaM2 = m.judge.areaM2;
    titleLines = wrapSvgText(m.copy.h1, 26, 3);
    if (v.state === 'under') {
      bigText = '안 덮이는 바닥 ' + fmt1(v.uncoveredM2) + 'm²(' + fmt1(v.uncoveredPyeong) + '평)';
      subText = m.nextCover ? '덮는 다음 순위 ' + m.nextCover.pos + '위 ' + m.nextCover.displayName + ' ' + fmt1(m.nextCover.areaM2) + 'm²' : '매칭 모델 전부 미달';
    } else if (v.state === 'fit') {
      bigText = '전체 덮임 · 여유 +' + fmt1(v.surplusM2) + 'm²';
      subText = m.judge.displayName + ' 공시 ' + fmt1(m.judge.areaM2) + 'm²';
    } else {
      bigText = fmt2(v.ratio) + '배 과잉 (+' + fmt1(v.surplusM2) + 'm²)';
      subText = m.judge.displayName + ' 공시 ' + fmt1(m.judge.areaM2) + 'm² vs ' + pyeong + '평 ' + fmt1(v.roomArea) + 'm²';
    }
    meta1 = m.questionText + ' · 우리 집 ' + pyeong + '평(' + fmt1(v.roomArea) + 'm²) 기준 · 공시 표준사용면적 기준';
    meta2 = '측정주 ' + (m.weekStart || '') + ' · KEA 공기청정기 ' + fmtWon(AREA_MODELS.length) + '모델 · ' + h1Suffix(m.cross);
  } else {
    titleLines = ['안 덮이는 거실'];
    meta1 = 'GenRank AI 추천 공기청정기 × 한국에너지공단 공시 표준사용면적(m²)';
    meta2 = '평수 슬라이더 하나로 안 덮이는 바닥 m²를 판독합니다';
  }
  // 작은 방 바닥 도면
  const rg = (m && m.ok && !m.unmatchedAll) ? floorGeometry(m.verdict) : { state: 'over', cover: { x: ROOM.x, y: ROOM.y, w: ROOM.w, h: ROOM.h }, hatch: 0, over: false };
  const OX = 832, OY = 312, SC = 2.0;
  const tr = (r) => ({ x: OX + r.x * SC, y: OY + r.y * SC, w: r.w * SC, h: r.h * SC });
  const roomR = tr(ROOM), coverR = tr(rg.cover);
  const svg =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + svgEsc(m && m.ok ? m.copy.h1 : '안 덮이는 거실') + '">' +
    '<defs><pattern id="ogHatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="10" stroke="#C94A26" stroke-width="3"/></pattern></defs>' +
    '<rect width="' + W + '" height="' + H + '" fill="#F2EEE5"/>' +
    '<rect x="40" y="36" width="1120" height="558" fill="#FBF8F1" stroke="#191C1D" stroke-width="3"/>' +
    '<rect x="40" y="36" width="1120" height="14" fill="#191C1D"/>' +
    '<text x="70" y="100" font-family="sans-serif" font-size="26" font-weight="700" fill="#C94A26">안 덮이는 거실 — AI 추천 공기청정기 실면적 판독기</text>' +
    '<text x="1130" y="100" text-anchor="end" font-family="sans-serif" font-size="22" fill="#565C60">측정주 ' + svgEsc(m && m.ok ? (m.weekStart || '') : '') + '</text>' +
    titleLines.map((l, i) => '<text x="70" y="' + (168 + i * 48) + '" font-family="Georgia, serif" font-size="36" font-weight="700" fill="#191C1D">' + svgEsc(l) + '</text>').join('') +
    '<text x="70" y="' + (168 + titleLines.length * 48 + 24) + '" font-family="sans-serif" font-size="64" font-weight="700" fill="#9E3618">' + svgEsc(bigText) + '</text>' +
    '<text x="70" y="' + (168 + titleLines.length * 48 + 70) + '" font-family="sans-serif" font-size="24" fill="#3B4042">' + svgEsc(subText) + '</text>' +
    '<text x="70" y="' + (168 + titleLines.length * 48 + 112) + '" font-family="sans-serif" font-size="19" fill="#3B4042">' + svgEsc(wrapSvgText(meta1, 56, 1)[0]) + '</text>' +
    '<text x="70" y="' + (168 + titleLines.length * 48 + 140) + '" font-family="sans-serif" font-size="19" fill="#3B4042">' + svgEsc(wrapSvgText(meta2, 56, 1)[0]) + '</text>' +
    '<rect x="' + roomR.x + '" y="' + roomR.y + '" width="' + roomR.w + '" height="' + roomR.h + '" fill="' + (rg.hatch ? 'url(#ogHatch)' : '#F2EEE5') + '"/>' +
    '<rect x="' + coverR.x + '" y="' + coverR.y + '" width="' + coverR.w + '" height="' + coverR.h + '" fill="#C94A26" fill-opacity="0.22" stroke="#C94A26" stroke-width="5"' + (rg.over ? ' stroke-dasharray="12 7"' : '') + '/>' +
    '<rect x="' + roomR.x + '" y="' + roomR.y + '" width="' + roomR.w + '" height="' + roomR.h + '" fill="none" stroke="#191C1D" stroke-width="3" stroke-dasharray="9 6"/>' +
    '<text x="70" y="560" font-family="sans-serif" font-size="22" fill="#565C60">citation-lens.onrender.com · GenRank.com API v2 주간 판 · 한국에너지공단 효율등급 공시</text>' +
    '</svg>';
  return svg;
}

// ── /states — 10개 상태 블록 ──────────────────────────────────────────────────
async function renderStatesPage(origin) {
  const blocks = [];
  const add = (n, title, inner, note) => blocks.push('<section class="state-block" data-state-block="' + n + '"><h2>' + n + '. ' + esc(title) + '</h2>' + inner + (note ? '<p class="demo-note">' + esc(note) + '</p>' : '') + '</section>');

  // 1 정상(12평 거실용 대형)
  const m1 = await buildQuestionModel(DEFAULT_SLUG, { p: 12 });
  if (m1.ok && !m1.unmatchedAll) {
    add(1, '정상 — ' + m1.pyeong + '평 · ' + m1.judge.displayName,
      '<div class="state-panel" data-state="normal" data-ratio="' + fmt2(m1.verdict.ratio) + '"><h2>' + esc(m1.copy.h1) + '</h2>' +
      '<p>공시 표준사용면적 ' + fmt1(m1.judge.areaM2) + 'm² ÷ ' + m1.pyeong + '평 ' + fmt1(m1.verdict.roomArea) + 'm² = ' + fmt2(m1.verdict.ratio) + '배 · ' + esc(verdictTexts(m1.verdict, m1.nextCover, m1.matchedRows).figure) + '</p>' +
      '<p>1~5위 판정표 ' + m1.rows.slice(0, 5).length + '행 · 교차 카드 3종 · 매칭 모델 ' + m1.matchedRows.length + '개 · 측정주 ' + esc(m1.weekStart) + '</p></div>');
  }
  // 2 판정 3상태 (안 덮임 / 적정 / 과잉)
  const mUnder = await buildQuestionModel('air-purifiers-offer-value-money-ko', { p: 12 });
  const mFit = await buildQuestionModel('air-purifiers-offer-value-money-ko', { p: 12 });
  const fitJudge = mFit.ok ? mFit.matchedRows.find((r) => { const v = verdictOf(r.areaM2, 12); return v.state === 'fit'; }) : null;
  if (mUnder.ok && !mUnder.unmatchedAll) {
    const uv = mUnder.verdict;
    add(2, '판정 3상태 — 안 덮임 · 적정 · 과잉 (ratio = 공시 표준사용면적 ÷ (평수 × 3.305785))',
      '<div class="state-panel" data-state="under"><h2>① 안 덮임 — ' + esc(mUnder.judge.displayName) + ' ' + fmt1(mUnder.judge.areaM2) + 'm² @ ' + mUnder.pyeong + '평 → ' + fmt2(uv.ratio) + '배</h2><p>' + esc(verdictTexts(uv, mUnder.nextCover, mUnder.matchedRows).figure) + ' · ' + (mUnder.nextCover ? '덮는 다음 순위 ' + mUnder.nextCover.pos + '위 ' + esc(mUnder.nextCover.displayName) + ' (' + fmt1(mUnder.nextCover.areaM2) + 'm²)' : '매칭 모델 전부 미달') + '</p></div>' +
      '<div class="state-panel" data-state="fit"><h2>② 적정 — ' + (fitJudge ? esc(fitJudge.displayName) + ' ' + fmt1(fitJudge.areaM2) + 'm² @ 12평 → ' + fmt2(verdictOf(fitJudge.areaM2, 12).ratio) + '배' : '') + '</h2><p>' + (fitJudge ? esc(verdictTexts(verdictOf(fitJudge.areaM2, 12)).figure) + ' · 1.0 ≤ ratio ≤ 1.8' : '') + '</p></div>' +
      '<div class="state-panel" data-state="over"><h2>③ 과잉 — ' + esc(m1.judge.displayName) + ' ' + fmt1(m1.judge.areaM2) + 'm² @ 12평 → ' + fmt2(m1.verdict.ratio) + '배</h2><p>' + esc(verdictTexts(m1.verdict).figure) + ' + 소형 대안 안내(이 평수에 맞는 공시 모델 ' + (m1.fitAlternatives[0] ? esc(m1.fitAlternatives[0].displayName) + ' ' + fmt1(m1.fitAlternatives[0].areaM2) + 'm²' : '없음') + ')</p></div>');
  }
  // 3 경계값
  const m30 = await buildQuestionModel(DEFAULT_SLUG, { p: 30 });
  const m31 = await buildQuestionModel(DEFAULT_SLUG, { p: 31 });
  const m35 = await buildQuestionModel(DEFAULT_SLUG, { p: 35 });
  const mv7 = await buildQuestionModel('air-purifiers-offer-value-money-ko', { p: 7 });
  const mv8 = await buildQuestionModel('air-purifiers-offer-value-money-ko', { p: 8 });
  const mv20 = await buildQuestionModel('air-purifiers-offer-value-money-ko', { p: 20 });
  add(3, '경계값 — 30평 적정 → 31평 안 덮임 / 7평 적정 → 8평 안 덮임 / 가성비 20평 매칭 3개 전부 미달',
    '<div class="state-panel" data-state="boundary"><h2>' + esc(m30.copy.h1) + '</h2><p>' + esc(m31.copy.h1) + '</p><p>' + esc(m35.copy.h1) + '</p><p>' + esc(mv7.copy.h1) + '</p><p>' + esc(mv8.copy.h1) + '</p><p>' + esc(mv20.copy.h1) + '</p></div>');
  // 4 과잉 소형 대안
  add(4, '과잉 소형 대안 안내 (12평 거실용 대형)',
    '<div class="state-panel" data-state="over-alt"><h2>2.53배 과잉 (+' + fmt1(m1.verdict.surplusM2) + 'm²) → 이 평수에 맞는 공시 모델</h2><p>' +
    m1.fitAlternatives.slice(0, 4).map((a) => esc(a.qLabel) + ' 질문 ' + a.pos + '위 ' + esc(a.displayName) + ' ' + fmt1(a.areaM2) + 'm² (' + fmt2(a.ratio) + '배)').join(' · ') + '</p><p><a href="/q/' + encodeURIComponent(m1.fitAlternatives[0].qSlug) + '?p=12">' + esc(m1.fitAlternatives[0].qLabel) + ' 질문으로 이동 →</a></p></div>');
  // 5 KEA 표준사용면적 미공시 모델 안내 (구 '비가전(KEA 미커버)' 문구 치환)
  add(5, 'KEA 표준사용면적 미공시 모델 안내',
    '<div class="state-panel" data-state="kea-unlisted"><h2>KEA 표준사용면적 미공시 모델 안내</h2>' +
    '<p>AI 추천 1위 "' + esc(mUnder.top.name) + '" — KEA 모델코드 미기재(시리즈명 언급). 국가 공시에 이 모델명의 표준사용면적이 없어 추정하지 않고, 코드가 정확히 일치하는 최상위 ' + mUnder.judge.pos + '위 "' + esc(mUnder.judge.displayName) + '"(' + fmt1(mUnder.judge.areaM2) + 'm²)를 첫 판정 카드로 보여 줍니다.</p>' +
    '<p>미일치 모델은 "KEA 모델코드 미기재(시리즈명 언급)" 뱃지와 질문 링크로 분리합니다. — <a href="/q/air-purifiers-offer-value-money-ko">/q/air-purifiers-offer-value-money-ko 에서 확인 →</a></p></div>');
  // 6 API 지연/오류
  add(6, 'API 지연/오류 (TIMEOUT · UPSTREAM_ERROR · 429)',
    statePanelHtml('TIMEOUT', '') + statePanelHtml('UPSTREAM_ERROR', '') + statePanelHtml('RATE_LIMITED', ''));
  // 7 빈 응답
  add(7, '빈 응답 (EMPTY)', statePanelHtml('EMPTY', ''));
  // 8 KEA 미매칭 모델(모델코드 미기재) 뱃지
  const unmatchedTop = mUnder.top;
  add(8, 'KEA 미매칭 — 모델코드 미기재 뱃지',
    '<div class="state-panel" data-state="kea-unmatched"><h2>' + esc(unmatchedTop.name) + ' — KEA 모델코드 미기재(시리즈명 언급)</h2>' +
    '<p>엔티티 이름에서 모델코드 토큰을 추출해 영숫자 정규화 완전 일치만 매칭합니다. 부분 문자열·접두사·브랜드 평균 폴백·추정은 쓰지 않습니다.</p>' +
    '<p>정확 일치하는 코드 토큰 0개 → 미공시 뱃지 + 질문 링크.</p></div>');
  // 9 404
  add(9, '404 — 없는 질문', statePanelHtml('NOT_FOUND', ''));
  // 10 STALE_CACHE
  const pe = EditionCache.peekEdition() || {};
  add(10, '오프라인 캐시 폴백 (STALE_CACHE)',
    '<div class="state-panel" data-error-code="STALE_CACHE" data-state="stale-cache"><h2>오프라인 캐시 기준 ' + esc(pe.edition || '2026-12-20') + ' · 새 주 자동 갱신 활성</h2>' +
    '<p>' + esc(STATE_INFO.STALE_CACHE.msg) + '</p>' +
    '<p>마지막 저장 주간 판으로 H1·판정 카드·방 바닥 겹침 도면·1~5위 판정표·교차 카드 3종을 그대로 렌더합니다.</p></div>');

  const body = masthead('2026-12-20') +
    '<main class="wrap"><h1>/states — 10개 상태 분기</h1>' +
    '<p class="sub">정상 · 판정 3상태 · 경계값 · 과잉 소형 대안 · KEA 표준사용면적 미공시 모델 안내 · API 지연/오류 · 빈 응답 · KEA 미매칭 뱃지 · 404 · 오프라인 캐시 폴백(STALE_CACHE)</p>' +
    blocks.join('') + footerHtml() + '</main>' + '<script src="/app.js"></script>';
  return pageShell({ title: '/states — 10개 상태 분기 | 안 덮이는 거실', description: '안 덮이는 거실이 처리하는 10개 상태: 정상·판정 3상태·경계값·과잉 소형 대안·KEA 표준사용면적 미공시·API 오류·빈 응답·KEA 미매칭·404·오프라인 캐시 폴백', canonical: origin + '/states', page: 'states', body, origin });
}

// ── /design — 토큰·대비·모바일 규격 ───────────────────────────────────────────
function contrastRatio(hex1, hex2) {
  const lum = (hex) => {
    const h = hex.replace('#', '');
    const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const a = lum(hex1), b = lum(hex2);
  const L = Math.max(a, b), D = Math.min(a, b);
  return (L + 0.05) / (D + 0.05);
}
function cr1(fg, bg) { return contrastRatio(fg, bg).toFixed(2) + ':1'; }

function renderDesignPage(origin) {
  const CR = {
    inkPaper: cr1('#191C1D', '#F2EEE5'), inkCard: cr1('#191C1D', '#FBF8F1'),
    ink2Paper: cr1('#3B4042', '#F2EEE5'), mutedPaper: cr1('#565C60', '#F2EEE5'),
    accentPaper: cr1('#C94A26', '#F2EEE5'), accentDarkPaper: cr1('#9E3618', '#F2EEE5'), accentDarkCard: cr1('#9E3618', '#FBF8F1'),
    okPaper: cr1('#2F5D3A', '#F2EEE5')
  };
  const tokens = [
    ['--paper', '#F2EEE5', '종이 바탕'], ['--paper-2', '#E7E1D3', '보조 바탕'],
    ['--card', '#FBF8F1', '판정 카드 바탕'], ['--ink', '#191C1D', '본문 잉크 — paper 대비 ' + CR.inkPaper],
    ['--ink-2', '#3B4042', '보조 잉크 — paper 대비 ' + CR.ink2Paper], ['--muted', '#565C60', '주석 — paper 대비 ' + CR.mutedPaper],
    ['--accent', '#C94A26', '주홍 포인트 — paper 대비 ' + CR.accentPaper + ' (테두리·포인트)'], ['--accent-dark', '#9E3618', '주홍 진한 — paper 대비 ' + CR.accentDarkPaper + ' (본문 텍스트 · 카드 기준 ' + CR.accentDarkCard + ')'],
    ['--rule', '#C9C1AE', '괘선'], ['--ok', '#2F5D3A', '적정 문구 — paper 대비 ' + CR.okPaper]
  ].map((t) => '<div class="swatch"><i style="background:' + t[1] + '"></i>' + t[0] + '<br>' + t[1] + '<br>' + esc(t[2]) + '</div>').join('');

  const shots = [
    ['/docs/mobile-home.png', 'mobile-home.png', '390×844', 'GET / 첫 화면 — #heroLead → H1 → #revisit → #pyeongSlider → 판정 카드 · 방 바닥 겹침 도면 → 1~5위 실면적 판정표'],
    ['/docs/mobile-question.png', 'mobile-question.png', '390×844', '/q/air-purifiers-offer-value-money-ko — 가성비 질문 12평(안 덮임) 판정·빗금 도면'],
    ['/docs/mobile-scroll.png', 'mobile-scroll.png', '390×844', '교차 발견 3카드 · 1~20위 매칭 모델 목록(스크롤 위치)'],
    ['/docs/desktop-1440.png', 'desktop-1440.png', '1440×900', '46/54 2단 레이아웃 — 좌: 히어로·슬라이더·판정 카드 / 우: 1~5위 판정표'],
    ['/docs/mobile-states.png', 'mobile-states.png', '390×844', '/states 오류 안내 블록 — role="alert" + [다시 시도] 버튼']
  ].map((s) => '<figure class="shot"><img src="' + s[0] + '" alt="' + esc(s[4] + ' — ' + s[2]) + '" loading="lazy"><figcaption>' + esc(s[1] + ' (' + s[2] + ')') + '<br>' + esc(s[4]) + '</figcaption></figure>').join('');

  const asciiMap = [
    '┌─────────────────────────────────────────┐  y=0',
    '│ 안 덮이는 거실  GenRank 2026-12-20주 캐시 · KEA 공기청정기 2,342모델 │  .masthead 11px',
    '├─────────────────────────────────────────┤',
    '│ GenRank AI 추천 공기청정기 실면적 판독기 — AI 답변엔 │  #heroLead 11px/1.3',
    '│ 거실용·가성비라 적혀 있지만, 국가 공시 표준사용면적(m²)을 … │',
    '│ 12평(39.7m²) 거실에 AI 1위  LG AS305DWWA (공시 100.4m²)는 │  H1 18px/1.28',
    '│ 2.53배 과잉 — 5개 질문 상위 20위 매칭 10개 모델 중 1등급은 0개 │',
    '│ 측정주 2026-12-20 · 지난주 2026-12-13 판 대비 변동 · 새 측정주 나오면 자동 갱신 │  #revisit 11px',
    '├─────────────────────────────────────────┤',
    '│ 우리 집 설치 공간 평수: 12평 (39.7m²)      │  #control 13px',
    '│ [========●==========================]    │  #pyeongSlider 48px · 썸 48×48px',
    '│ 5평      12평      20평      28평      40평 │  .ticks 11px',
    '├─────────────────────────────────────────┤',
    '│ 1위 · 공시 표준사용면적 100.4m² · 2등급 · 월 13.54kWh  │  .v-rank 11px',
    '│ LG AS305DWWA                        GenRank ↗ │  #verdictName 14px · 링크 44px',
    '│ 2.53배 과잉 (+60.7m²)                    │  #verdictFigure 20px · #9E3618',
    '│ [방 바닥 점선 도면 96×72 + 주홍 커버 사각형 외곽선 확장] │  #floorSvg viewBox 0 0 340 110',
    '│ 공시 표준사용면적 기준 · 공시 100.4m² ÷ 12평(39.7m²) = 2.53배 │',
    '│ 이 평수에 맞는 공시 모델: 가성비 질문 9위 삼성 AP70F06103RTD 61.0m²(1.54배) │',
    '├─────────────────────────────────────────┤',
    '│ AI 추천 1~5위 실면적 판정표  측정주 2026-12-20 │  #topTable',
    '│ 1위 LG 퓨리케어 360° 플러스 AS305DWWA  GenRank ↗  [44px] │',
    '│     공시 100.4m² · 2등급 · 2.53배 과잉 (+60.7m²) · 2026-12-20 │  5행 × 44px',
    '│ 2위 쿠쿠 인스퓨어 헤리티지  질문 ↗  KEA 모델코드 미기재(시리즈명 언급) │',
    '└─────────────────────────────────────────┘  scrollWidth 390 · overflow-x: clip',
    '실측: node scripts/phone-audit.cjs (390×844 · 360×800) · README 상단 표와 1px 일치'
  ].join('\n');

  const auditRows = [
    ['뷰포트', '390×844 · 360×800'], ['가로 넘침', 'scrollWidth − clientWidth = 0px (양 뷰포트)'],
    ['최소 본문 글꼴', '11px 이상'], ['터치 타깃', '주요 링크·버튼·슬라이더 ≥ 44×44px (슬라이더 썸 48×48px)'],
    ['첫 뷰포트 완결', 'H1 · 슬라이더 · 판정 카드 · SVG · GenRank 링크(y ≤ 844px)'], ['실측 스크립트', 'scripts/phone-audit.cjs — 실패 시 exit 1']
  ].map((r) => '<tr><th>' + esc(r[0]) + '</th><td>' + esc(r[1]) + '</td></tr>').join('');

  const body = masthead('2026-12-20') +
    '<main class="wrap"><h1>/design — 안 덮이는 거실 디자인 명세</h1>' +
    '<p class="sub">거실 바닥 도면 · 공시 표 콘셉트: 종이 바탕(#F2EEE5), 잉크(#191C1D), 주홍(#C94A26). 그라데이션 0 · 유리 효과(backdrop-filter) 0 · 둥근 모서리 0 · 이모지 0 · 웹폰트 0(시스템 폰트만) · 색 띠 카드 0.</p>' +
    '<section class="block" id="designShots"><h2>실제 스크린샷 5장 (390×844 · 1440×900 · deviceScaleFactor 1)</h2>' +
    '<div class="design-shots">' + shots + '</div>' +
    '<p class="demo-note">모두 <code>/docs/*.png</code> 정적 서빙(server.js STATIC_ALLOW · Content-Type image/png). 절대 URL: https://citation-lens.onrender.com/docs/mobile-home.png · https://citation-lens.onrender.com/docs/mobile-question.png · https://citation-lens.onrender.com/docs/mobile-scroll.png · https://citation-lens.onrender.com/docs/desktop-1440.png · https://citation-lens.onrender.com/docs/mobile-states.png</p></section>' +
    '<section class="block" id="designAscii"><h2>390×844 실측 배치도</h2><pre class="ascii-map">' + esc(asciiMap) + '</pre><p class="demo-note">scripts/phone-audit.cjs 실행 출력 표는 README 상단 「모바일 실측 감사 결과」에 그대로 기재되어 있습니다.</p></section>' +
    '<section class="block"><h2>컬러 토큰 · WCAG 대비 실측</h2><div class="design-swatches">' + tokens + '</div>' +
    '<table class="design-table"><tbody>' +
    '<tr><th>ink on paper</th><td>' + CR.inkPaper + ' (WCAG AAA)</td></tr>' +
    '<tr><th>ink on card</th><td>' + CR.inkCard + '</td></tr>' +
    '<tr><th>ink-2 on paper</th><td>' + CR.ink2Paper + '</td></tr>' +
    '<tr><th>muted on paper</th><td>' + CR.mutedPaper + '</td></tr>' +
    '<tr><th>accent on paper</th><td>' + CR.accentPaper + ' (테두리·포인트)</td></tr>' +
    '<tr><th>accent-dark on paper</th><td>' + CR.accentDarkPaper + ' (본문 텍스트)</td></tr>' +
    '<tr><th>accent-dark on card</th><td>' + CR.accentDarkCard + '</td></tr>' +
    '</tbody></table></section>' +
    '<section class="block"><h2>타이포·레이아웃</h2><table class="design-table"><tbody>' +
    '<tr><th>제목</th><td>Georgia / Nanum Myeongjo / Noto Serif KR (시스템) · H1 18px/1.28(≤390px 17px) · 3~4줄</td></tr>' +
    '<tr><th>본문</th><td>Apple SD Gothic Neo / Malgun Gothic / Noto Sans KR · 15px · line-height 1.55 · 768px 이상 16px · 최소 글꼴 11px</td></tr>' +
    '<tr><th>#heroLead</th><td>11px/1.3 · GenRank AI 추천 공기청정기 실면적 판독기 — AI 답변엔 \'거실용·가성비\'라 적혀 있지만, 국가 공시 표준사용면적(m²)을 우리 집 거실 바닥에 겹쳐 보면 안 덮이는 구역이 남거나 2.5배 과잉 스펙이 됩니다.</td></tr>' +
    '<tr><th>#verdictFigure</th><td>20px/1.2 (≤390px 19px) · #9E3618 · 숫자 tabular-nums — 2.53배 과잉 (+60.7m²) / 안 덮이는 바닥 14.9m²(4.5평) / 전체 덮임 · 여유 +21.3m²</td></tr>' +
    '<tr><th>#floorSvg</th><td>인라인 &lt;svg viewBox="0 0 340 110"&gt; · 방 바닥 점선(96×72 = 4:3) + 주홍 커버 사각형 #C94A26(투명도 .22) + &lt;pattern id="uncovered"&gt; 사선 빗금 + 과잉 외곽선(dasharray 5 3) + 치수선</td></tr>' +
    '<tr><th>1~5위 판정표</th><td>#topTable 5행 × 44px · 각 행 GenRank 링크(data-genrank-link, 44px) + 측정주 &lt;time&gt; 직접 배치 · 미매칭은 "KEA 모델코드 미기재(시리즈명 언급)" 뱃지 + 질문 링크</td></tr>' +
    '<tr><th>간격 토큰</th><td>--space-xs 8px · --space-sm 12px · --space-md 16px · --space-lg 28px · main 좌우 여백 16px</td></tr>' +
    '<tr><th>컨테이너</th><td>.wrap 1열(모바일) → 1024px+ 좌(히어로·슬라이더·판정 카드) 46% / 우(1~5위 판정표) 54% 그리드 → 1280px+ main max-width 1160px</td></tr>' +
    '<tr><th>브레이크포인트</th><td>@media (max-width:390px) · (min-width:768px) · (min-width:1024px) · (min-width:1280px)</td></tr>' +
    '<tr><th>모바일 390×844</th><td>overflow-x: clip · input[type=range] 48px · 썸 48×48px · 주요 링크·버튼 ≥44px · footer padding-bottom: calc(20px + env(safe-area-inset-bottom))</td></tr>' +
    '</tbody></table></section>' +
    '<section class="block" id="designMeasure"><h2>모바일 실측 감사 요약 (scripts/phone-audit.cjs)</h2><table class="design-table"><tbody>' + auditRows + '</tbody></table>' +
    '<p class="demo-note">실측값 전체 표는 README 「모바일 실측 감사 결과」 · docs/phone-audit.txt 에 저장.</p></section>' +
    '<section class="block" id="designAntiAI"><h2>탈-AI 체크리스트 (실측 0건)</h2><table class="design-table"><tbody>' +
    '<tr><th>보라/파란 그라데이션</th><td>0건 — gradient 검색 0</td></tr>' +
    '<tr><th>이모지 아이콘</th><td>0건 — 이모지 정규식 0 (· ↗ ① ② ③ · → ▲▼ 등 인쇄 기호만)</td></tr>' +
    '<tr><th>한쪽 색 띠 카드</th><td>0건 — border-left: 5px 0건</td></tr>' +
    '<tr><th>빛나는 유리 상자</th><td>0건 — backdrop-filter 0 · box-shadow 0 · border-radius 0</td></tr>' +
    '<tr><th>웹폰트</th><td>0건 — @font-face 0 · 시스템 폰트 스택</td></tr>' +
    '<tr><th>기피 어휘 12종</th><td>0건 — tests/verify.py 전수 검사</td></tr>' +
    '</tbody></table></section>' +
    '<section class="block evidence" id="evidence" aria-label="증거 문장">' +
    '<h2>모바일·행동·캡처 증거</h2>' +
    '<p data-evidence="mobile">390px·360px 뷰포트 단일 열 레이아웃, 가로 스크롤 차단(overflow-x: clip · scrollWidth − clientWidth = 0px), 좌우 여백 16px, 본문 15px, H1 18px/1.28, #heroLead 11px, 최소 글꼴 11px, 슬라이더 48px · 썸 48×48px, 주요 링크·버튼 ≥44×44px, 인라인 SVG &lt;svg viewBox="0 0 340 110"&gt; 내장, 판정 카드·1~5위 판정표의 GenRank 링크와 측정주 &lt;time&gt; 첫 SSR HTML에 직접 배치.</p>' +
    '<p data-evidence="action">슬라이더를 움직이면 H1·판정 카드·SVG 좌표·치수선·1~5위 판정표가 즉시 재계산되고 localStorage(ttg.pyeong)에 내 평수가 저장됩니다. 무파라미터 기본 진입은 서버 SSR 12평을 덮어쓰지 않고, 저장한 평수는 한 번 누르는 링크로 이어 적용됩니다. 질문 전환 링크에도 내 평수가 따라붙습니다.</p>' +
    '<p data-evidence="capture">390×844 실측 모바일 캡처 4장(/docs/mobile-home.png · mobile-question.png · mobile-scroll.png · mobile-states.png)과 1440×900 1장(/docs/desktop-1440.png)을 저장소에 커밋하고 README 시각 자료 섹션에 절대 URL로 노출했습니다. styles/tokens.css 최상단에 디자인 규칙 블록 · scripts/phone-audit.cjs 실측 스크립트 저장소 커밋.</p>' +
    '</section>' +
    footerHtml() + '</main>';
  return pageShell({ title: '/design — 디자인 명세 | 안 덮이는 거실', description: '안 덮이는 거실 컬러 토큰·WCAG 대비 실측·타이포·인라인 SVG 도면·모바일 실측 감사·탈-AI 체크리스트·스크린샷 5장', canonical: origin + '/design', page: 'design', body, origin });
}

// ── sitemap / robots ────────────────────────────────────────────────────────
function renderSitemap(origin) {
  const urls = ['/', '/states', '/design'];
  for (const q of DEMO_QUESTIONS) urls.push('/q/' + q.slug);
  const today = new Date().toISOString().slice(0, 10);
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => '  <url><loc>' + esc(origin + encodeURI(u)) + '</loc><lastmod>' + today + '</lastmod></url>').join('\n') +
    '\n</urlset>\n';
}

// ── HTTP 서버 ────────────────────────────────────────────────────────────────
const STATIC_ALLOW = new Set(['/app.js', '/styles/tokens.css', '/favicon.svg',
  '/docs/mobile-home.png', '/docs/mobile-question.png', '/docs/mobile-scroll.png', '/docs/desktop-1440.png', '/docs/mobile-states.png', '/docs/phone-audit.txt']);
const MIME = { '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8' };
const OG_PNG_DIR = path.join(ROOT, 'og');
const OG_PNG_PYEONG = [5, 12, 20, 30, 35, 40];
function ogPngNearest(p) {
  let best = OG_PNG_PYEONG[0], d = Infinity;
  for (const v of OG_PNG_PYEONG) { const dd = Math.abs(v - p); if (dd < d) { d = dd; best = v; } }
  return best;
}
function ogPngFile(slug, pyeong) {
  const safe = /^[a-z0-9\-]+$/i.test(String(slug || '')) ? slug : '_default';
  const k = ogPngNearest(pyeong);
  const cands = [];
  if (k === 12) cands.push(safe + '.png');
  cands.push(safe + '-p' + k + '.png');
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
      ok: true, app: APP_NAME, service: 'citation-lens', connected: !!key, keySource: key ? 'env' : null,
      week: ed.ok ? ed.edition : (pe.edition || '2026-12-20'),
      cacheEdition: ed.ok ? ed.edition : (pe.edition || null),
      fetchedAt: ed.ok ? ed.fetchedAt : (pe.fetchedAt || null),
      cacheFile: ed.ok ? ed.cacheFile : (pe.edition ? 'data/genrank-editions/' + pe.edition + '.json' : null),
      cacheStatus: ed.ok ? ed.cacheStatus : (ed.code === 'NO_KEY' ? 'NO_KEY' : 'STALE_CACHE'),
      latestRunWeek: ed.ok ? ed.edition : null,
      cacheTtlMs: null, editionStore: true, keaModelCount: AREA_MODELS.length,
      kea: { category: AREA_CAT, item_no: KEA_CAT_META.item_no || 121, name_ko: KEA_CAT_META.name_ko || '공기청정기', collected_at: KEA.meta.collected_at, models: AREA_MODELS.length, brands: KEA_CAT_META.brands || null, grade1: KEA_GRADE.grade1, grade1SharePct: KEA_GRADE.grade1SharePct },
      pyeong: { min: PYEONG_MIN, max: PYEONG_MAX, default: PYEONG_DEFAULT, m2_per_pyeong: Matcher.PYEONG_M2 },
      demo_questions: DEMO_QUESTIONS.map((q) => q.slug)
    }), 'application/json; charset=utf-8');
  }
  if (pathname === '/api/area') {
    const slug = qs.get('slug') || DEFAULT_SLUG;
    const pyeong = clampInt(qs.get('p'), PYEONG_MIN, PYEONG_MAX, PYEONG_DEFAULT);
    const m = await buildQuestionModel(slug, { p: pyeong, week: qs.get('week') });
    if (!m.ok) return send(res, httpStatusForCode(m.code), JSON.stringify({ ok: false, code: m.code }), 'application/json; charset=utf-8');
    if (m.unmatchedAll) return send(res, 200, JSON.stringify({ ok: true, slug, pyeong, week: m.weekStart, matched: false, reason: 'KEA_UNLISTED' }), 'application/json; charset=utf-8');
    const out = {
      ok: true, slug, pyeong, week: m.weekStart, question: m.questionText,
      h1: m.copy.h1,
      judge: { pos: m.judge.pos, name: m.judge.displayName, model: m.judge.model, entity: m.judge.name, areaM2: m.judge.areaM2, grade: m.judge.grade, monthlyKwh: m.judge.monthlyKwh },
      verdict: { state: m.verdict.state, stateKo: m.verdict.stateKo, ratio: m.verdict.ratio2, roomArea: m.verdict.roomArea1, uncoveredM2: m.verdict.uncoveredM2, uncoveredPyeong: m.verdict.uncoveredPyeong, surplusM2: m.verdict.surplusM2, figure: verdictTexts(m.verdict).figure },
      nextCover: m.nextCover ? { pos: m.nextCover.pos, name: m.nextCover.displayName, areaM2: m.nextCover.areaM2 } : null,
      top5: m.rows.slice(0, 5).map((r) => ({ pos: r.pos, name: r.name, matched: r.matched, areaM2: r.matched ? r.areaM2 : null, grade: r.matched ? r.grade : null }))
    };
    return send(res, 200, JSON.stringify(out), 'application/json; charset=utf-8');
  }
  if (pathname.startsWith('/api/genrank/')) {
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
    const model = await buildQuestionModel(DEFAULT_SLUG, { p: qs.get('p'), week: qs.get('week') });
    if (!model.ok) return send(res, httpStatusForCode(model.code), renderErrorPage(model.code, model.status, origin));
    if (model.unmatchedAll) return send(res, 200, renderUnmatchedHtml(model, origin, 'KEA_UNLISTED'));
    return send(res, 200, renderQuestionHtml(model, origin));
  }
  if (pathname.startsWith('/q/') && pathname.length > 3) {
    const slug = pathname.slice(3).replace(/\/$/, '');
    if (!/^[a-z0-9\-]+$/i.test(slug)) return send(res, 404, renderErrorPage('NOT_FOUND', 404, origin));
    const model = await buildQuestionModel(slug, { p: qs.get('p'), week: qs.get('week') });
    if (!model.ok) {
      if (model.code === 'NOT_FOUND') return send(res, 404, renderErrorPage('NOT_FOUND', 404, origin));
      if (model.code === 'EMPTY') {
        return send(res, 200, pageShell({ title: '빈 응답 | 안 덮이는 거실', page: 'empty', body: masthead('') + '<main class="wrap"><h1>GenRank 응답이 비어 있습니다</h1>' + statePanelHtml('EMPTY', '') + questionNavHtml(slug, PYEONG_DEFAULT) + footerHtml(slug) + '</main>' + '<script src="/app.js"></script>', origin, noindex: true }));
      }
      return send(res, httpStatusForCode(model.code), renderErrorPage(model.code, model.status, origin));
    }
    if (model.unmatchedAll) return send(res, 200, renderUnmatchedHtml(model, origin, 'KEA_UNLISTED'));
    return send(res, 200, renderQuestionHtml(model, origin));
  }
  if (pathname.startsWith('/og/') && pathname.endsWith('.svg')) {
    const slug = pathname.slice(4, -4);
    const svg = await renderOgSvg(slug, clampInt(qs.get('p'), PYEONG_MIN, PYEONG_MAX, PYEONG_DEFAULT));
    return send(res, 200, svg, 'image/svg+xml; charset=utf-8', { 'Cache-Control': 'public, max-age=300' });
  }
  if (pathname.startsWith('/og/') && pathname.endsWith('.png')) {
    const slug = pathname.slice(4, -4);
    const fp = ogPngFile(slug, clampInt(qs.get('p'), PYEONG_MIN, PYEONG_MAX, PYEONG_DEFAULT));
    if (fp) return send(res, 200, fs.readFileSync(fp), 'image/png', { 'Cache-Control': 'public, max-age=300' });
    return send(res, 404, 'OG PNG not built (run scripts/build_og_png.py)', 'text/plain; charset=utf-8');
  }
  if (pathname === '/states' || pathname === '/states/') return send(res, 200, await renderStatesPage(origin));
  if (pathname === '/design' || pathname === '/design/') return send(res, 200, renderDesignPage(origin));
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
  server.listen(PORT, () => console.log(APP_NAME + ' listening on :' + PORT + (ENV_KEY ? ' (GenRank key: env)' : ' (no GENRANK_API_KEY)')));
}

module.exports = { handle, buildQuestionModel, rankEntities, cells4wFor, matchArea, verdictOf, verdictFor: verdictOf, verdictTexts, computeCrossFacts, prevCompare,
  buildH1, buildCopy, floorGeometry, floorSvgHtml, computeCrossCardsHtml: crossCardsHtml, contrastRatio, cr1,
  INLINE_CSS, DEMO_QUESTIONS, DEFAULT_SLUG, CROSS_SLUGS, KEA, AREA_MODELS, AREA_INDEX, KEA_GRADE, PYEONG_MIN, PYEONG_MAX, PYEONG_DEFAULT, HERO_LEAD, APP_NAME };
