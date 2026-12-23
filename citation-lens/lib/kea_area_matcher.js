'use strict';
/* ============================================================================
 * lib/kea_area_matcher.js — KEA 공기청정기 공시 표준사용면적(m²) 정확 매칭 · 판정 엔진
 * ----------------------------------------------------------------------------
 * 데이터: data/kea_power_index.json / models.air_purifier (한국에너지공단 효율관리제도
 *         eep.energy.or.kr 공시 2,342모델 — 표준사용면적(m²)·효율등급·월간 소비전력(kWh))
 * 매칭 규칙 (스펙 §3-4):
 *   1) 엔티티 이름에서 모델코드 토큰([A-Za-z0-9][A-Za-z0-9\/\.-]{3,}) 추출
 *   2) 영숫자만 남겨 대문자로 정규화 (non-alnum 제거: AC-28W20FWS → AC28W20FWS)
 *   3) KEA 모델명을 같은 규칙으로 정규화한 인덱스와 "완전 일치"만 매칭
 *      — 부분 문자열·접두사·브랜드 평균 폴백·추정 없음. 미일치는 unmatched(미공시 뱃지)
 * 판정 (스펙 §3-2): ratio = area_m2 ÷ (평수 × 3.305785)
 *   ratio < 1.0        → under  (안 덮임)
 *   1.0 ≤ ratio ≤ 1.8  → fit    (적정)
 *   ratio > 1.8        → over   (과잉)
 * ========================================================================== */

const PYEONG_M2 = 3.305785;
const RATIO_FIT_MAX = 1.8;

function normCode(s) {
  return String(s == null ? '' : s).toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** 엔티티 이름 → 모델코드 후보 토큰(정규화). 4자 이상 + 영문·숫자 모두 포함 */
function codeTokens(entityName) {
  const raw = String(entityName == null ? '' : entityName).match(/[A-Za-z0-9][A-Za-z0-9\-/\.]{3,}/g) || [];
  const out = [];
  const seen = new Set();
  for (const rt of raw) {
    const t = normCode(rt);
    if (t.length < 4) continue;
    if (!/[A-Z]/.test(t) || !/\d/.test(t)) continue;
    if (seen.has(t)) continue;
    seen.add(t);
    out.push(t);
  }
  return out;
}

/** KEA 공기청정기 모델 배열 → 정규화 코드 인덱스 (같은 코드가 여러 행이면 no 오름차순 목록) */
function buildIndex(models) {
  const idx = new Map();
  for (const m of models || []) {
    const k = normCode(m.model);
    if (!k) continue;
    if (!idx.has(k)) idx.set(k, []);
    idx.get(k).push(m);
  }
  for (const [k, list] of idx) {
    list.sort((a, b) => (parseInt(a.no, 10) || 0) - (parseInt(b.no, 10) || 0));
  }
  return idx;
}

/** 코드 후보 → KEA 모델 (동일 코드 복수 행이면: 엔티티 이름에 브랜드가 들어가는 행 우선, 없으면 첫 행) */
function pickModel(list, entityName) {
  if (!list || !list.length) return null;
  if (list.length === 1) return list[0];
  const hay = String(entityName || '').toLowerCase();
  for (const m of list) {
    const b = String(m.brand || '').toLowerCase();
    if (b && hay.includes(b)) return m;
  }
  return list[0];
}

/**
 * matchAirPurifier(entityName, idx)
 * → { matched: true, model, code } | { matched: false, code: null, tokens }
 */
function matchAirPurifier(entityName, idx) {
  const tokens = codeTokens(entityName);
  for (const t of tokens) {
    if (idx.has(t)) {
      const model = pickModel(idx.get(t), entityName);
      if (model) return { matched: true, model, code: t };
    }
  }
  return { matched: false, code: null, tokens };
}

function round1(v) { return Math.round(Number(v) * 10) / 10; }
function round2(v) { return Math.round(Number(v) * 100) / 100; }

/**
 * verdictFor(areaM2, pyeong)
 * → { ratio, ratio2, state, stateKo, roomArea, roomArea1, areaM2,
 *     uncoveredM2, uncoveredPyeong, surplusM2, surplusPyeong }
 *   under: uncoveredM2 = roomArea - areaM2 (안 덮이는 바닥), uncoveredPyeong = pyeong - areaM2/PYEONG_M2
 *   fit/over: surplusM2 = areaM2 - roomArea (덮고 남는 면적 · 과잉 배수는 ratio)
 */
function verdictFor(areaM2, pyeong) {
  const area = Number(areaM2);
  const p = Number(pyeong);
  const roomArea = p * PYEONG_M2;
  const ratio = area / roomArea;
  let state, stateKo;
  if (ratio < 1.0) { state = 'under'; stateKo = '안 덮임'; }
  else if (ratio <= RATIO_FIT_MAX) { state = 'fit'; stateKo = '적정'; }
  else { state = 'over'; stateKo = '과잉'; }
  return {
    ratio,
    ratio2: round2(ratio),
    state,
    stateKo,
    pyeong: p,
    roomArea: round2(roomArea),
    roomArea1: round1(roomArea),
    areaM2: round1(area),
    uncoveredM2: state === 'under' ? round1(roomArea - area) : null,
    uncoveredPyeong: state === 'under' ? round1(p - area / PYEONG_M2) : null,
    surplusM2: state === 'under' ? null : round1(area - roomArea),
    surplusPyeong: state === 'under' ? null : round1(area / PYEONG_M2 - p)
  };
}

/** KEA 공기청정기 등급 분포: { total, grade1, grade1SharePct } */
function keaGradeStats(models) {
  const total = (models || []).length;
  const grade1 = (models || []).filter((m) => m.grade === 1).length;
  return { total, grade1, grade1SharePct: total ? round1(grade1 / total * 100) : 0 };
}

module.exports = {
  PYEONG_M2,
  RATIO_FIT_MAX,
  normCode,
  codeTokens,
  buildIndex,
  matchAirPurifier,
  verdictFor,
  keaGradeStats,
  round1,
  round2
};
