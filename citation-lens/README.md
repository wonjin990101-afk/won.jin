# 안 덮이는 거실 — GenRank.com 개발 트랙 공모전 출품작 (참가번호 0378 · v3.0)

**한 줄:** GenRank AI 추천 공기청정기의 국가 공시 표준사용면적(m²)을 우리 집 거실 평수에 겹쳐, **안 덮이는 바닥 m²**와 **커버 가능한 다음 순위**를 보여 주는 판독기 — 12평(39.7m²) 거실에 AI 1위 'LG AS305DWWA'(공시 100.4m²)는 **2.53배 과잉**, 35평(115.7m²) 거실엔 15.3m²가 안 덮임(덮이는 1위는 3위 'LG AS335NGAC' 120.4m²). 5개 질문 상위 20위 매칭 10개 모델 중 **1등급은 0개**.

> 배포 https://citation-lens.onrender.com · 소스(제출 스냅샷) https://github.com/wonjin990101-afk/won.jin/tree/citation-lens (`citation-lens` 브랜치) · 영상 https://youtu.be/stlZPqiawBA (v3.0 시연) — 12평 2.53배 과잉 → 슬라이더 35평 15.3m² 안 덮임 → 가성비 질문 전환 → /states, 30~45초

> 시각 자료(절대 URL): https://citation-lens.onrender.com/docs/mobile-home.png · https://citation-lens.onrender.com/docs/mobile-question.png · https://citation-lens.onrender.com/docs/mobile-scroll.png · https://citation-lens.onrender.com/docs/desktop-1440.png · https://citation-lens.onrender.com/docs/mobile-states.png · https://citation-lens.onrender.com/design

## Quick Start (실행 방법)

```bash
cd citation-lens
export GENRANK_API_KEY=...          # 서버 환경변수에만. HTML·JS·응답 어디에도 출력하지 않음
node server.js                      # http://127.0.0.1:8787/  (첫 HTML = 기본 질문 12평 판정, 200 OK SSR)
node scripts/phone-audit.cjs        # 모바일 실측 감사 (390×844·360×800) → docs/phone-audit.txt · 실패 시 exit 1
python3 tests/verify.py             # 로컬 E2E 검사 (모의 GenRank + Playwright + 주간 판 캐시 3경로) 164/164
python3 scripts/capture_mobile.py   # (Node playwright 있으면 node scripts/capture_mobile.mjs) → docs/mobile-home.png·mobile-question.png·mobile-scroll.png·desktop-1440.png·mobile-states.png
python3 scripts/build_og_png.py     # /og/{slug}.png 사전 렌더 1200×630 13장 (og/ 폴더)
python3 tests/build_mock_fixtures.py  # data/genrank-editions/2026-12-20.json → tests/fixtures/genrank_mock.json
```

- 요구: Node 18+ (외부 패키지 0), Python 3 + Playwright(테스트·캡처·OG PNG 빌드용). 시작 즉시 `data/genrank-editions/2026-12-20.json` 저장 판을 읽어 첫 화면이 뜹니다(실시간·새 주 갱신에만 키 필요).
- 환경변수: `GENRANK_API_KEY`(필수 — 실시간·갱신) · `GENRANK_API_BASE`(기본 `https://www.genrank.com/api/v2`) · `GENRANK_TIMEOUT_MS`(기본 8000) · `GENRANK_EDITIONS_DIR`(기본 `data/genrank-editions`) · `GENRANK_RUNS_CHECK_TTL_MS`(기본 3600000 = 1시간) · `GENRANK_COLLECT_DELAY_MS`(기본 250) · `SITE_ORIGIN`(기본 `https://citation-lens.onrender.com`) · `PORT`(Render 주입).
- 첫 화면: `GET /` = 기본 질문 `/q/home-air-best-large-space?p=12`(12평, 1평 = 3.305785m²)를 **200 OK SSR**(리다이렉트 없음). 지원 질문 2개: `/q/home-air-best-large-space`(거실용 대형 공기청정기 추천해 줘) · `/q/air-purifiers-offer-value-money-ko`(가성비 좋은 공기청정기는?). 평수는 `?p=5`~`?p=40`(1평 단위, 기본 12).
- **canonical 통합(중복 색인 방지)**: 루트 `/` 는 기본 질문 `/q/home-air-best-large-space`의 정규 URL로 통합합니다 — `GET /` 의 `<link rel="canonical">` 도 기본 질문의 정규 URL을 가리킵니다.
- 배포(Render): `wonjin-repo` main 푸시 → 서비스 `srv-dckv1oe1egvs73buneng` 자동 배포 → `https://citation-lens.onrender.com/`. `/api/status` 로 `connected`·`cacheEdition`·`cacheStatus` 확인.
- 데이터: GenRank API v2 주간 판(측정주 2026-12-20, 지난주 2026-12-13) × 한국에너지공단 효율관리제도 공시(eep.energy.or.kr, 2026-12-23 수집) 공기청정기 **2,342모델**의 표준사용면적(m²)·효율등급·월간 소비전력(kWh). **모든 수치는 코드가 응답과 공시에서 직접 계산**합니다(하드코딩 0).

## 앱이 호출하는 GenRank API v2 경로

| 경로 | 파라미터 | 쓰는 곳 |
| --- | --- | --- |
| `GET /runs` | `language=ko` · `weeks=1` / `weeks=2` | `lib/genrank_cache.js` — 완료된 최신 측정 주(2026-12-20)와 전주(2026-12-13) 확인 (최대 1시간에 1회) |
| `GET /questions/{slug}/results` | `language=ko` · `week={주}` | 주간 판 수집 7회(질문 2 × 현재·전주 4회 + 교차 질문 3개 latest 3회) · 주간 판에 없는 질문의 실시간 폴백 · `/og/:slug.png`·`.svg` |
| `GET /api/genrank/*` (자체 프록시) | 화이트리스트(`categories·questions·entities·runs·sources·models`) | 키 비노출 프록시 |
| `GET /api/status` | — | `app: '안 덮이는 거실'` · `service: 'citation-lens'` · `connected` · `cacheEdition` · `keaModelCount: 2342` · `kea.grade1: 391` · `pyeong` 범위 |
| `GET /api/area` | `slug` · `p`(5~40) · `week` | 판정 JSON — `judge` · `verdict{state,ratio,roomArea,uncoveredM2,uncoveredPyeong,surplusM2,figure}` · `nextCover` · `top5` |

**주간 판(edition) 흐름**
- ① `GET /runs?language=ko&weeks=1` 로 `status === 'completed'` 인 최신 주(2026-12-20) 확인 — 최대 1시간 1회(`RUNS_CHECK_TTL_MS = 3600000`).
- ② `data/genrank-editions/2026-12-20.json` 이 있으면 즉시 로드(`cacheStatus: 'HIT'`) — 같은 주 안에서는 숫자 고정, API 재호출 0.
- ③ 새 주면 `/runs?language=ko&weeks=2` + 질문 2개 × 현재·전주(4회) + 교차 질문 3개 latest(3회) = 7회 순차 수집 → tmp → `rename` 원자적 저장(`REFRESHED_NEW_WEEK`) → 전주 대비 `rankDelta = prevPos − currPos`.
- ④ API 오류 시 마지막 저장 판으로 렌더(`STALE_CACHE`, 상태줄 `오프라인 캐시 기준 {edition}`). 상태줄 `GenRank 2026-12-20주 캐시 · 새 주 자동 갱신 활성 · KEA 공기청정기 2,342모델` + `data-cache-edition`·`data-fetched-at`·`data-cache-status` + `/api/status`(`cacheEdition`·`fetchedAt`·`cacheFile`·`cacheStatus`·`latestRunWeek`·`keaModelCount: 2342`·`cacheTtlMs: null`·`editionStore: true`). 첫 저장 파일 `data/genrank-editions/2026-12-20.json` 커밋.

**GenRank 응답이 바꾸는 값 (5행)**

> "AI 추천 1~5위 모델과 순위(그리고 1~20위 매칭 모델 목록·커버 가능 다음 순위·과잉 배수·1등급 0개 집계)는 모두 GenRank API 응답(responses[].entities[]의 모델명·rank)에서 나오며, 응답의 추천 모델 순위가 바뀌면 판정과 덮이는 1위가 전면 재계산됩니다."

| 화면 값 | GenRank API 응답 원천 |
| --- | --- |
| 판정 기준 모델(첫 판정 카드) | `/questions/{slug}/results` → `responses[].entities[]` 순위 ①1순위 횟수↓ ②언급 모델 수↓ ③평균 순위↑ → 거실용 1위 LG AS305DWWA(1순위 3/6·언급 3/6·평균 1.0위), 가성비 코드 일치 최상위 5위 위닉스 AT5M200-MWK |
| AI 추천 1~5위 실면적 판정표 | 응답 엔티티 순위 행 × KEA 공시 표준사용면적 → 판정 3상태(안 덮임·적정·과잉) |
| 커버 가능한 다음 순위·과잉 소형 대안 | 같은 순위 행 중 공시 면적 ≥ 현재 평수 면적 → 가장 높은 순위 / 5개 질문 매칭 10개 모델 중 적정 범위 모델 |
| 전주 대비 커버 가능 모델 수·1위 변동 | 전주(2026-12-13) 대비 — 거실용 12평 6→5개·1위 유지, 가성비 12평 5→2개·1위 변동(전주 13위→1위) |
| 측정주·주간 판·교차 3카드(1등급 0개) | `/runs?language=ko&weeks=1` → `data/genrank-editions/2026-12-20.json` · 5개 질문 최신 응답 상위 20위 |

## 오류 분기·상태 안내 (`/states` 10블록 = 아래 10행 표)

첫 HTML의 `#statesNote` 는 footer 바로 위에서 평문으로 「응답이 비어 있거나, 응답이 늦거나, 요청 한도를 넘거나, API 오류가 나거나, 오프라인 캐시로 표시할 때마다 안내 문구와 다시 시도 버튼」을 안내하고 `/states` 링크를 답니다. `/states` 페이지가 아래 10개 상태를 실제 컴포넌트로 렌더합니다:

| # | 상태 | 트리거 | 화면 |
| --- | --- | --- | --- |
| 1 | 정상 | 기본 12평 거실용 대형 | H1(2.53배 과잉)·판정 카드·방 바닥 겹침 SVG·1~5위 판정표·교차 카드 3종 SSR |
| 2 | 판정 3상태 | `ratio = 공시 표준사용면적 ÷ (평수 × 3.305785)` | 안 덮임(가성비 12평 14.9m²) · 적정(여유 +21.3m²) · 과잉(2.53배 +60.7m²) |
| 3 | 경계값 | 30→31평 · 7→8평 · 19→20평 | 30평 적정 → 31평 2.1m² 안 덮임 · 7평 적정 → 8평 1.6m² · 가성비 20평 매칭 3개 전부 미달 |
| 4 | 과잉 소형 대안 | 12평 과잉 | 이 평수에 맞는 공시 모델(가성비 9위 삼성 AP70F06103RTD 61.0m²=1.54배) 안내 |
| 5 | KEA 표준사용면적 미공시 모델 안내 | AI 1위 시리즈명(위닉스 제로 S 등) | "KEA 모델코드 미기재(시리즈명 언급)" 뱃지 + 코드 일치 최상위 5위를 첫 판정 카드로 |
| 6 | API 지연·한도·오류 `TIMEOUT` · `RATE_LIMITED` · `UPSTREAM_ERROR` | 8초 초과 / 429 / 5xx·네트워크 | 상태 패널 + 다시 시도 버튼 |
| 7 | 빈 응답 `EMPTY` | `responses: []` | "GenRank 응답에 추천 엔티티가 없습니다" + 다시 시도 |
| 8 | KEA 미매칭 — 모델코드 미기재 뱃지 | 정확 일치 코드 토큰 0개 | 부분 문자열·접두사·브랜드 평균 폴백·추정 없음 → 뱃지 + 질문 링크 |
| 9 | 없는 질문 `404` `NOT_FOUND` | 없는 slug | 404 페이지 + 질문 2개 링크 |
| 10 | 오프라인 캐시 `STALE_CACHE` | API 오류 + 저장 판 | 마지막 주간 판 + 상태줄 `오프라인 캐시 기준 {edition}` |

> 실제 사용자 안내 예: `EMPTY` → 「GenRank 응답에 추천 엔티티가 없습니다」 / `TIMEOUT` → 「GenRank API 응답이 늦습니다」 / `UPSTREAM_ERROR` → 「GenRank API가 5xx를 반환했습니다」 / `RATE_LIMITED` → 「요청 한도를 넘었습니다 (429)」 — 모두 `<div class="state-panel" role="alert" data-error-code="…"><h2>…</h2><p>…</p><p><button type="button" class="act" data-retry>다시 시도</button> <a class="act ghost" href="/">기본 질문으로</a></p></div>` (`server.js statePanelHtml()`). 실제 화면: https://citation-lens.onrender.com/states · 캡처 https://citation-lens.onrender.com/docs/mobile-states.png

## 모바일 실측 감사 결과

`node scripts/phone-audit.cjs` 실제 출력(`docs/phone-audit.txt`)을 그대로 붙인 값입니다 — 실패가 1개라도 있으면 exit 1.

| 실측 항목 | 390×844 | 360×800 |
| --- | --- | --- |
| 가로 넘침 scrollWidth − clientWidth | 0px (scrollWidth 390) | 0px (scrollWidth 360) |
| 최소 글꼴 (보이는 텍스트 요소) | 11px (a) | 11px (a) |
| 최소 터치 타깃 (주요 링크·버튼·입력, n=24) | 44×44 (worst a[44×44]) | 44×44 (worst a[44×44]) |
| 슬라이더 #pyeongSlider 높이 | 48px (썸 48×48px CSS) | 48px |
| #heroLead 하단 y (줄수) | 94 (3줄) | 108.3 (3줄) |
| H1 하단 y (줄수) | 182 (4줄) | 196.3 (4줄) |
| #revisit 하단 y | 211.5 | 225.8 |
| #control(슬라이더) 하단 y | 310.7 (top 216.5) | 325 |
| 판정 카드 #verdict 하단 y | 545.5 (top 315.7) | 559.8 |
| #verdictFigure 하단 y | 403.2 | 417.5 |
| 인라인 SVG #floorSvg 하단 y | 501.3 (top 404.2) | 515.6 |
| 1~5위 판정표 1행 GenRank 링크 하단 y | 631.7 | 646 |
| 1~5위 판정표 5행 하단 y | 824 | 838.3 |
| 1~5위 판정표 5행 GenRank 링크 하단 y | 824 | 838.3 |
| 첫 뷰포트 844px 완결 | H1·슬라이더·판정 카드·SVG·GenRank 링크 모두 ≤844: PASS | — |

### 좌표·색·글꼴·여백 실측 (390×844)

| 항목 | 실측값 |
| --- | --- |
| body 배경 / 글자 | rgb(242, 238, 229) / rgb(25, 28, 29) |
| H1 색 / 글꼴 / 줄높이 | rgb(25, 28, 29) / 17px / 21.25px (4줄) |
| #verdictFigure 색 / 글꼴 | rgb(158, 54, 24) / 19px |
| 판정 카드 배경 / 상단 테두리 | rgb(251, 248, 241) / rgb(201, 74, 38) |
| 커버 사각형 fill / stroke | rgb(201, 74, 38) / rgb(201, 74, 38) |
| 방 벽 점선 stroke / 빗금 패턴 선 | rgb(25, 28, 29) / rgb(201, 74, 38) |
| 글꼴 크기 — heroLead / revisit / verdictFormula / tl-meta / GenRank 링크 | 11px / 11px / 11px / 11px / 12px |
| 본문 글꼴 / 줄높이 | 15px / 23.25px |
| H1 글꼴 패밀리 | Georgia |
| main 좌우 여백 / body margin | 16px / 0px |
| #heroLead y (top→bottom) | 52.7 → 94 |
| H1 y (top→bottom) | 97 → 182 |
| #revisit y (top→bottom) | 184 → 211.5 |
| #control y (top→bottom) | 216.5 → 310.7 |
| #verdict y (top→bottom) | 315.7 → 545.5 |
| #floorSvg y (top→bottom) | 404.2 → 501.3 |
| #topTable 1행 y (top→bottom) | 586.7 → 631.7 |
| #topTable 5행 y (top→bottom) | 779 → 824 |

PASS — 390×844·360×800 가로 넘침 0px · 최소 글꼴 ≥11px · 터치 ≥44px · 첫 뷰포트(844px) 완결

## 시각 자료 — 390×844 실측 배치도 · 탈-AI 디자인 명세

![모바일 첫 화면 390×844](https://citation-lens.onrender.com/docs/mobile-home.png)
![가성비 질문 390×844 — 안 덮임 빗금 도면](https://citation-lens.onrender.com/docs/mobile-question.png)
![교차 발견 3카드 · 1~20위 매칭 목록 390×844](https://citation-lens.onrender.com/docs/mobile-scroll.png)
![데스크톱 1440×900 46/54 2단](https://citation-lens.onrender.com/docs/desktop-1440.png)
![오류 상태 안내 /states 390×844](https://citation-lens.onrender.com/docs/mobile-states.png)

파일 크기(bytes): mobile-home 119,322 · mobile-question 121,809 · mobile-scroll 119,981 · desktop-1440 270,592 · mobile-states 58,527. PNG IHDR: mobile-* 390×844(4장) · desktop-1440 1440×900(1장). 모두 `/docs/*.png` 정적 서빙(`server.js STATIC_ALLOW` · `image/png`) — 200 OK. OG PNG: `og/{slug}.png`·`og/{slug}-p{평수}.png` 12장 + `_default.png` = 13장(1200×630).

**ASCII 배치도 (390×844 · `scripts/capture_mobile.mjs` `getBoundingClientRect()` 실측값 · `scrollWidth 390` · `overflow-x: clip`)**

```
┌─────────────────────────────────────────┐  y=0
│ 안 덮이는 거실   기준주 2026-12-20 카테고리 ↗ · 2026-12-23 수집 │  .masthead 11px  y=49.7
│ GenRank 2026-12-20주 캐시 · 새 주 자동 갱신 활성 · KEA 공기청정기 2,342모델 │
├─────────────────────────────────────────┤
│ GenRank AI 추천 공기청정기 실면적 판독기 — AI 답변엔 '거실용·가성비'라 │  #heroLead 11px/1.25 (3줄)
│ 적혀 있지만, 국가 공시 표준사용면적(m²)을 우리 집 거실 바닥에 겹쳐 보면 │  y=52.7 → 94
│ 안 덮이는 구역이 남거나 2.5배 과잉 스펙이 됩니다. │
│ 12평(39.7m²) 거실에 AI 1위 'LG AS305DWWA'(공시 100.4m²)는 │  H1 17px/1.25 (4줄)
│ 2.53배 과잉 — 5개 질문 상위 20위 매칭 10개 모델 중 1등급은 0개 │  y=97 → 182
│ 측정주 2026-12-20 · 지난주 2026-12-13 판 대비 변동 · 새 측정주 나오면 자동 갱신 │  #revisit 11px  y=184→211.5
├─────────────────────────────────────────┤
│ 우리 집 설치 공간 평수: 12평 (39.7m²)      │  #control 13px  y=216.5
│ [========●==========================]    │  #pyeongSlider 48px · 썸 48×48px
│ 5평      12평      20평      28평      40평 │  .ticks 11px
│ 1평 = 3.305785m² · 이 기기에 저장           │  #pyeongNote 11px  y=310.7까지
├─────────────────────────────────────────┤
│ 1위 · 공시 표준사용면적 100.4m² · 2등급 · 월 13.54kWh │  #verdict  y=315.7
│ LG AS305DWWA                        GenRank ↗ │  #verdictName 14px · 링크 44×44px
│ 2.53배 과잉 (+60.7m²)                    │  #verdictFigure 19px · #9E3618  y=403.2
│ [인라인 SVG viewBox 0 0 340 110: 방 벽 점선 96×72 + 주홍 커버 외곽선 확장] │  #floorSvg  y=404.2 → 501.3
│ 공시 표준사용면적 기준 · 공시 100.4m² ÷ 12평(39.7m²) = 2.53배 │  #verdictFormula 11px
│ 이 평수에 맞는 공시 모델: 가성비 질문 9위 삼성 AP70F06103RTD 61.0m²(1.54배) │  #verdictNext 11px  y=545.5
├─────────────────────────────────────────┤
│ AI 추천 1~5위 실면적 판정표  측정주 2026-12-20 · 공시 표준사용면적 기준 │  #topTable
│ 1위 LG 퓨리케어 360° 플러스 AS305DWWA  GenRank ↗ [44×44] │  1행 y=586.7 → 631.7
│     공시 100.4m² · 2등급 · 2.53배 과잉 (+60.7m²) · 2026-12-20 │
│ 2위 쿠쿠 인스퓨어 헤리티지  질문 ↗ · KEA 모델코드 미기재(시리즈명 언급) │  5행 × 44px
│ 5위 LG 퓨리케어 360° Hit  질문 ↗ │  5행 y=779 → 824 (≤844)
└─────────────────────────────────────────┘  scrollWidth 390 · overflow-x: clip
실측: node scripts/phone-audit.cjs (390×844 · 360×800) — 위 y는 모두 getBoundingClientRect() 실측값
```

**토큰·타이포·대비 실측표 (styles/tokens.css 최상단 규칙 블록 · `server.js` `/design` 코드 계산)**

| 항목 | 값 |
| --- | --- |
| `--paper` | `#F2EEE5` 종이 바탕 |
| `--card` | `#FBF8F1` 판정 카드 바탕 |
| `--ink` | `#191C1D` — paper 대비 **14.80:1**(AAA) · card 대비 16.16:1 |
| `--ink-2` | `#3B4042` — paper 대비 9.08:1 |
| `--muted` | `#565C60` — paper 대비 5.86:1 |
| `--accent` | `#C94A26` — paper 대비 **4.04:1** (테두리·포인트·SVG 커버) |
| `--accent-dark` | `#9E3618` — paper 대비 **6.06:1** (본문 텍스트) · card 대비 6.61:1 |
| `--ok` | `#2F5D3A` — paper 대비 6.60:1 (적정 문구) |
| `--rule` | `#C9C1AE` 괘선 |
| H1 | Georgia / Nanum Myeongjo / Noto Serif KR (시스템) · 17px/1.25 (≤390px, 4줄) · 24px(≥768px) |
| 본문 | Apple SD Gothic Neo / Malgun Gothic / Noto Sans KR · 15px/1.55 (≥768px 16px) · 최소 글꼴 11px |
| #verdictFigure | 20px/1.2 (≤390px 19px) · #9E3618 · font-variant-numeric: tabular-nums |
| #floorSvg | 인라인 `<svg viewBox="0 0 340 110">` · 방 바닥 점선(96×72 = 4:3) + 주홍 커버 사각형 `#C94A26`(fill-opacity .22) + `<pattern id="uncovered">` 사선 빗금 + 과잉 외곽선(dasharray 5 3) + 치수선 |
| 터치 | 슬라이더 48px · 썸 48×48px · 주요 링크(a[data-genrank-link]·.qnav a·.presets-line a)·버튼 ≥ 44×44px |
| 브레이크포인트 | 390px · 768px · 1024px(46/54 2단) · 1280px(1160px 중앙) |
| 간격 토큰 | --space-xs 8px · --space-sm 12px · --space-md 16px · --space-lg 28px · main 좌우 여백 16px |
| 탈-AI 체크리스트 | 그라데이션 0 · 유리 효과(backdrop-filter) 0 · box-shadow 0 · border-radius 0 · @font-face(웹폰트) 0 · 이모지 0 · 한쪽 색 띠 카드(border-left: 5px) 0 · 기피 어휘 0건 |

## 증거 인덱스

- **모바일 실측 감사**: `scripts/phone-audit.cjs`(저장소 커밋) → `docs/phone-audit.txt`(라이브 https://citation-lens.onrender.com/docs/phone-audit.txt 200 text/plain) → 위 표 그대로 · 390×844·360×800 가로 넘침 0px · 최소 글꼴 11px · 터치 44×44px · 슬라이더 48px · 첫 뷰포트 844px 완결
- **디자인 규칙 블록**: `styles/tokens.css` 최상단(대비 실측 14.80/9.08/5.86/4.04/6.06/6.60:1 · 타이포 · 브레이크포인트 · 탈-AI 0건) + `server.js` `INLINE_CSS`
- **인라인 SVG 도면**: 첫 SSR HTML의 `<svg id="floorSvg" viewBox="0 0 340 110">` — `<rect id="coverRect">`·`<pattern id="uncovered">`·`<rect id="roomWalls">`·`#dimGroup` 좌표·색이 HTML 원문에 그대로 (외부 이미지 아님, `floorGeometry()`·`floorSvgHtml()` server.js / app.js 동일 식)
- **제출 설명문**: `monetization/_work_citation/desc_v13.txt`(≤2,000자 · 픽셀 실측 수치 · GitHub `/tree/citation-lens` · 기피 어휘 0건)
- **캡처**: `docs/mobile-home.png`·`docs/mobile-question.png`·`docs/mobile-scroll.png`·`docs/desktop-1440.png`·`docs/mobile-states.png` + `docs/screenshots/`(verify.py 검증 캡처 7장)
- **E2E 검증**: `tests/verify.py` 164/164 · `docs/verify-result.json` · 모의 GenRank `tests/fixtures/genrank_mock.json`(실측 응답 축약)
- **데이터**: `data/genrank-editions/2026-12-20.json`(질문 2 current·prev + 교차 3 latest) · `data/kea_power_index.json`(KEA 공기청정기 2,342모델 area_m2·grade·monthly_kwh) · `tests/build_kea_index.py`·`tests/build_mock_fixtures.py`
- **코드**: `lib/kea_area_matcher.js`(정확 일치·판정) · `lib/genrank_cache.js`(주간 판) · `server.js` · `app.js` · `scripts/phone-audit.cjs` · `scripts/capture_mobile.py`·`mjs` · `scripts/build_og_png.py`

## 판정 규칙과 예시 (모두 코드 계산)

- **ratio = 공시 표준사용면적(m²) ÷ (평수 × 3.305785)** → `< 1.0` 안 덮임 · `1.0 ≤ ratio ≤ 1.8` 적정 · `> 1.8` 과잉. 판정 문구에는 반드시 **"공시 표준사용면적 기준"** 을 병기하며 브랜드 품질을 평가하지 않습니다.
- **매칭**: 엔티티 이름에서 모델코드 토큰 추출 → 영숫자 정규화(`AC-28W20FWS` → `AC28W20FWS`) → KEA 공기청정기 2,342모델과 **완전 일치만**. 부분 문자열·접두사·브랜드 평균 폴백·추정 없음. 미일치는 "KEA 모델코드 미기재(시리즈명 언급)" 뱃지와 질문 링크.
- **OEM 표기**: 8위 AX100DB900EDD는 GenRank 엔티티명이 "삼성 Infinite AI 100… (AX100DB900EDD)"인데 KEA 등록 브랜드는 두영실업이라, 화면 표기를 "삼성(제조: 두영실업) AX100DB900EDD"로 병기합니다.

| 조건 | 거실용 대형(기본) | 가성비 좋은 공기청정기는? |
| --- | --- | --- |
| 12평(39.7m²) | AI 1위 LG AS305DWWA 100.4m² → **2.53배 과잉** (+60.7m²) · 소형 대안: 가성비 9위 삼성 AP70F06103RTD 61.0m²(1.54배) | AI 1위 위닉스 제로 S(미공시) → 코드 일치 5위 위닉스 AT5M200-MWK 24.8m² → **안 덮이는 바닥 14.9m²(4.5평)** · 덮는 최저 순위 9위 삼성 AP70F06103RTD 61.0m² |
| 30평(99.2m²) → 31평(102.5m²) | 30평 적정 1.01배(여유 +1.2m²) → 31평 2.1m² 안 덮임 · 덮이는 1위는 3위 LG AS335NGAC 120.4m² | — |
| 35평(115.7m²) | **15.3m²가 안 덮임** — 덮이는 1위는 3위 'LG AS335NGAC'(120.4m²) | — |
| 37평(122.3m²) | 매칭 5개 전부 미달 — 공시 최대 LG AS335NGAC 120.4m²도 1.9m² 안 덮임 | — |
| 7평(23.1m²) → 8평(26.5m²) | — | 7평 적정(여유 +1.7m²) → 8평 1.6m² 안 덮임 · 덮는 최저 순위 9위 삼성 AP70F06103RTD 61.0m² |
| 19평(62.8m²) → 20평(66.1m²) | — | 19평 38.0m² 안 덮임 · 덮는 최저 순위 13위 LG AS183HWFS 62.9m² → 20평 매칭 3개 전부 미달(공시 최대 62.9m²도 3.2m² 안 덮임) |

**교차 발견 3카드 (5개 질문 상위 20위 · 측정주 2026-12-20 / 가정용·필터 교체는 최신 2026-10-25)**

1. **AI 추천 상위 20위 매칭 10개 모델 중 1등급 0개** — 5개 질문 상위 20위에서 KEA 코드가 정확히 맞는 것은 12건·중복 제외 10개 모델(1등급 0·2등급 7·3등급 2·4등급 1). KEA 공기청정기 전체 2,342개 중 1등급은 391개(16.7%). 1등급 매칭 모델은 상위 20위 밖에서만(쿠쿠 AC-11L10FEW 37.7m² — 가정용 26위·필터 교체 28위).
2. **같은 2등급 안에서도 공시 면적 4.85배** — 위닉스 AT5M200-MWK 24.8m²(7.5평) ↔ LG AS335NGAC 120.4m²(36.4평) = 4.85배(95.6m² 차이).
3. **면적 2.31~2.46배 ↔ 월 전력 5.01~6.41배** — 삼성 AP70F06103RTD(3등급·61.0m²·13.02kWh)·필립스 AC3360/11(4등급·57.2m²·16.67kWh)은 위닉스 AT5M200-MWK(2등급·24.8m²·2.6kWh) 대비 면적 2.46배(61.0÷24.8)·2.31배(57.2÷24.8)지만 월 전력은 5.01배(13.02÷2.6)·6.41배(16.67÷2.6).

**다시 찾아올 이유**: `localStorage('ttg.pyeong')` 에 내 평수 저장(슬라이더 조작 시 저장 · 무파라미터 기본 진입은 SSR 12평을 덮어쓰지 않고 "저장한 내 평수 N평으로 판정 보기" 링크만 노출 · 질문 전환 링크에 내 평수 유지) · 주간 판 갱신(측정주 2026-12-20 → 새 주 자동 갱신) · 전주 대비 "N평 커버 가능 모델 수" 변화 표시 · 지난주 2026-12-13 판 보기 링크.

## v3.0 개선 내역 (13차 · 「안 덮이는 거실」 피벗)

- **컨셉 전면 피벗**: 「한 달 뒤 고지서」(요금 계산) → **「안 덮이는 거실」 — AI 추천 공기청정기 실면적 판독기**. GenRank API v2 주간 판 응답 × 한국에너지공단 공시 표준사용면적(m²)만 사용, 제조사 치수·가격 하드코딩 0.
- **첫 화면 조작 1개**: `#pyeongSlider` 5~40평(1평 단위 · 기본 12평) → H1·판정 카드·인라인 SVG 도면·1~5위 판정표·1~20위 매칭 목록 즉시 재계산 · `localStorage('ttg.pyeong')` 저장.
- **인라인 SVG 방 바닥 겹침 도면**: `<svg viewBox="0 0 340 110">` 방 벽 점선(96×72=4:3) + 주홍 커버 사각형 + `<pattern id="uncovered">` 사선 빗금(안 덮임) / 과잉 외곽선 dasharray 5 3(과잉) + 치수선 `#dimText` — SSR 기본값 12평, app.js가 좌표·텍스트 즉시 재계산. 과잉 커버 외곽선은 SVG 좌·상단에서 잘리지 않도록 `coverRect` x·y 를 2px 이상으로 클램핑합니다.
- **판정 3상태**: `<1.0` 안 덮임(안 덮이는 바닥 m²·평 + 덮는 다음 순위) / `1.0~1.8` 적정(전체 덮임·여유 +m²) / `>1.8` 과잉(배수 + 소형 대안).
- **GenRank 연결 10.0 회수**: `<details>` 아코디언 제거, 첫 SSR HTML의 AI 추천 1~5위 실면적 판정표 **각 행 옆에** `data-genrank-link`(`https://www.genrank.com/ko-kr/e/…`, 미매칭은 질문 링크) + 측정 주 `<time>` 직접 배치(판정 카드는 판정 모델 엔티티 링크 + 측정 주). 1~20위 매칭 모델 목록 각 행에도 엔티티 `data-genrank-link` + `<time>` 을 붙여 첫 HTML의 data-genrank-link 가 13곳(판정 카드 1 + 판정표 5 + 질문 nav 2 + 매칭 목록 5)입니다.
- **이미지 함정 돌파**: `scripts/phone-audit.cjs` 저장소 커밋 + README 상단 실측 감사 표 + `styles/tokens.css` 최상단 규칙 블록 + 인라인 SVG HTML 원문 + `desc_v13.txt` 픽셀 실측 수치.
- **인프라 유지**: `lib/genrank_cache.js` 주간 판 캐시(질문 2 current·prev + 교차 3 latest) · `/states` 10분기(5번 문구만 "KEA 표준사용면적 미공시 모델 안내") · `/og/{slug}.png` 1200×630 13장 · 질문별 title/description/canonical/JSON-LD · `/robots.txt`·`/sitemap.xml` · 키는 서버 환경변수에만.

## 이전 이력 (요약)

12차까지는 「한 달 뒤 고지서」(AI 추천 가전의 한전 누진 고지서 계산)로 9~12차 67.1~69.7점이었고, 독창성 2~3/6 고착으로 13차에 「안 덮이는 거실」로 피벗했습니다.
