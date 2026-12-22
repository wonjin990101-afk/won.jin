# 협찬 빼고 보세요 — AI 추천 출처 속 대가성 협찬·제휴 링크 실측 필터

> **GenRank.com 개발 트랙 공모전 출품작 — v1.6 (8차 제출)**
> AI 추천에 달린 출처 원문을 서버가 직접 열어 **공정위 협찬 문구 · 제휴 링크 · 2년 넘은 옛날 글 · 삭제된 링크**를 실측하고, 광고 없는 원문만 남기는 웹 앱입니다.
>
> **공개 배포** <https://citation-lens.onrender.com> · **정적 체험판** <https://wonjin990101-afk.github.io/won.jin/citation-lens/>

## 심사 기준별 구현 근거 매핑 (사실·파일 위치만)

| 기준 | 구현한 것 | 파일 · 위치 |
| --- | --- | --- |
| 독창성 | AI 추천에 달린 인용 원문 **8곳을 서버가 실제 HTTP로 열어** 공정위 협찬 문구(`소정의 원고료`·`제공받아`)와 제휴 코드(`rel="sponsored"`·`utm_`·쿠팡/파트너스)를 찾아 **앞뒤 30자 스니펫**으로 공개. 탐지 원문은 **기본 켜짐 필터**로 가림. 뉴스 오탐(`협찬 논란`·`협찬사 모집`)과 부정 문맥(`광고·협찬·쿠팡파트너스 링크 없어요`)은 제외. **`협찬 원문 단독 근거 대조`** — `response_text` 추천 항목이 협찬·제휴 원문에만 등장하는지 줄 단위 표. | `lens-core.js` `detectSponsor`·`SPONSOR_PATTERNS`·`SPONSOR_GUARD`·`SPONSOR_NEG`·`soloEvidence`·`renderSoloBox` |
| 데이터의 새 쓰임 | GenRank API v2 실측 스크리닝(후보 32회) → 소비자 구매 직결 3질문 고정. 상위 인용 원문 24곳 실측: **열어 본 23곳 중 10곳(43.5%) 협찬·제휴 표기**, **연도 확인 22곳 중 6곳(27.3%)은 2년 넘은 글**, **질문당 깨끗한 원문 평균 4.3곳**. 협찬 탐지 0~1곳이면 **플랜 B**(광고·제휴 또는 2년 넘은 글 합산 비율)로 자동 전환. | `demo-data.js` `screening`·`audits` · `lens-core.js` `summarizeSponsor`·`aggregateSponsor`·`renderSponsorFacts` |
| 사용자와 문제 | 페르소나: **AI 추천을 보고 결제·예약하기 직전, 답에 달린 출처 링크 3개를 직접 열어 보는 2040 실속 소비자**. H1 `AI 추천 링크 10개 중 몇 개가 돈 받은 협찬 글일까?` · 첫 화면에 대표 질문 칩 3개 + 질문 선택 드롭다운(→ `/q/{slug}`, pushState + SSR) + 실측 팩트 3개 + 필터. | `lens-core.js` `renderLanding`·`renderSponsorFacts` · `app.js` `[data-question-select]` |
| 핵심 기능 | `[✓] 협찬·제휴 표기 원문 가리기`(기본 ON) · 원문 행마다 탐지 스니펫 배지·발행 연도·상태·원문 열기·GenRank 질문 페이지 · `광고 없는 원문 링크만 묶어 복사` · `다음 주 재측정 알림 (.ics)` · `공유 카드 (/og/{slug}.svg)` · 질문 페이지 `/q/{slug}`에 소비자용 실측 상단 + 운영자용 **1차 원문 발행 키트 4종**(FAQPage JSON-LD·팩트시트·편집자 체크리스트·게시용 HTML 블록) 접이식 2단계. | `lens-core.js` `renderSponsorPanel`·`renderSourceRow`·`cleanLinksText`·`buildRecheckIcs` · `app.js` `applySponsoredFilter` |
| 디자인과 만듦새 | 토큰 분리 **`styles/tokens.css`**(#F2EEE5·#191C1D·#C94A26 …). 명도 대비 **14.80:1**. 1440×900 첫 뷰포트에 히어로(y≈100)·실측 팩트(y≈430)·필터(y≈658). 375px 단일 열·390×844 가로 넘침 0·터치 44px. 그라데이션 0·유리 효과 0·이모지 0·웹폰트 0. `<head>` `design-audit-spec` JSON. | `styles/tokens.css` · `style.css` `v1.6` 블록 · `index.html` `#design-audit-spec` · `/design` |
| 검색 노출 | 질문별 동적 OG SVG `/og/{slug}.svg`(1200×630, `image/svg+xml`) · `<head>` **`ItemList` JSON-LD에 질문별 절대 URL `https://citation-lens.onrender.com/og/{slug}.svg`** · `/q/{slug}` `og:image:width/height=1200/630`·`og:image:type=image/svg+xml`·`og:image:alt`·`twitter:card=summary_large_image` · 루트 첫 HTML 본문에 질문별 og 절대 URL 텍스트 노출 · SSR 질문 3개 본문 포함. | `server.js` `ogCardSvg`·`injectPage`·`itemListScript` · `lens-core.js` `renderLanding` `data-og-index` |
| GenRank.com 연결 | 모든 데이터 블록·행에 `https://www.genrank.com/ko-kr/q/{slug}` · `/ko-kr/c/{key}` 딥링크와 측정 주 `<time datetime="2026-12-20">`. 스크리닝은 `/api/v2/categories/{key}/questions` → `/api/v2/questions/{slug}/results` 실응답. 측정 주 표기 · 스크리닝 기준일 · 출처 지수 링크. | `lens-core.js` `dataLinks`·`renderSponsorPanel`·`renderSponsorFacts` · `demo-data.js` `meta`·`screening` |
| 안정성 | `EMPTY` / `TIMEOUT` / `API_ERROR` / `BLOCKED_403` 분기 문구를 **루트 첫 HTML에 직접 렌더링**(`data-fallback-banners`) · `/states` 9블록(느린 응답·EMPTY·TIMEOUT·429·502·503·검색 0건·AUDIT_FAILED·BLOCKED_403) · 403/429/iframe/404는 분모에서 제외하고 `blockedReason` 표시 · 키는 서버 환경변수/메모리에만 · SSRF 차단 · `tests/verify.py` 전수 통과. | `server.js` `renderStatesPage` · `lens-core.js` `auditFlags`·`renderSourceRow`·`renderLanding` `fallbackBanners` · `server.js` `naverMobileUrl` |

## 디자인 · 상태 · 공유 카드(OG) 증거 인덱스 (최상단 노출)

- **디자인** — 토큰 파일 `styles/tokens.css`: 용지 `#F2EEE5` / 잉크 `#191C1D` / 주홍 `#C94A26` / 보조 `#34393B`·`#6D6759`·`#CFC6B5`. 명도 대비 **14.80:1**(잉크 on 용지, WCAG AAA). 모바일 375px 단일 열 · 390×844 가로 넘침 0 · 터치 영역 44px 이상. 1440×900 첫 뷰포트에 히어로·실측 팩트 3개·필터 바가 모두 들어옴(테스트가 y 좌표로 확인). 그라데이션 0건 · 유리 효과(`backdrop-filter`) 0건 · 이모지 0개 · 웹폰트 요청 0건. 화면: <https://citation-lens.onrender.com/design> · `<head>` `#design-audit-spec` JSON.
- **상태** — <https://citation-lens.onrender.com/states> 9블록: ① 느린 응답 10초 초과 ② `EMPTY` ③ `TIMEOUT` ④ `429 RATE_LIMITED` ⑤ `502 UPSTREAM_ERROR` ⑥ `503 UNAVAILABLE` ⑦ 검색 0건 ⑧ `AUDIT_FAILED` ⑨ **`BLOCKED_403`**(403·429·iframe·404). 각 블록에 `data-error-code`와 다시 시도. 루트 첫 HTML의 `<details data-fallback-banners>`에도 `BLOCKED_403`·`TIMEOUT`·`EMPTY`·`API_ERROR` 폴백 문구를 직접 렌더링.
- **공유 카드(OG)** — 질문별 절대 URL 3개: `https://citation-lens.onrender.com/og/health-vitamins-best-multivitamin-2.svg` · `https://citation-lens.onrender.com/og/home-appliances-small-transactional-air-fryer.svg` · `https://citation-lens.onrender.com/og/beauty-masks-best-general-2.svg`. `<head>` `ItemList` JSON-LD의 `image`에 같은 절대 URL. `/q/{slug}`는 `og:image`·`twitter:image`(1200×630, `og:image:type=image/svg+xml`, `og:image:alt`, `twitter:card=summary_large_image`). 루트 첫 HTML 본문 `data-og-index`에도 세 URL을 텍스트로 노출.
- **레이아웃 검증 3줄 명세**(루트 첫 HTML `<details open data-layout-spec>`): ① 375px 모바일 단일 열 · 1440×900 첫 뷰포트 내 히어로·실측 팩트·필터 · 터치 44px 이상 · 명도 대비 14.80:1 · 그라데이션·유리 효과·이모지·상투어 0건 ② `EMPTY`/`TIMEOUT`/`API_ERROR`/`BLOCKED_403` 분기 ③ 질문별 `/og/{slug}.svg` 절대 URL·`ItemList` JSON-LD.

## Quick Start (먼저 실행하기)

```bash
# 1) 로컬 실행 — Node.js 18+, 외부 패키지 0개 (npm install 불필요)
cd monetization/genrank-citation-lens
node server.js                       # → http://localhost:8787 (실측 스크리닝 스냅샷 3질문)

# 2) GenRank API 키 설정 — 배포 서버처럼 실응답으로 동작
GENRANK_API_KEY=grk_... node server.js   # 또는 화면 상단 '체험 모드 · API 연결'에서 키 입력(서버 메모리에만 보관)

# 3) E2E 테스트 (Playwright Chromium 필요)
python3 tests/verify.py              # 데스크톱·모바일 390×844·file://·모의 GenRank 실시간 흐름·협찬 탐지·오탐 제외·금지어 0·OG·폴백·.ics
```

- **배포본 첫 화면은 서버 환경변수 `GENRANK_API_KEY`로 GenRank API v2를 호출**합니다. `GET /api/status`가 `{"connected": true, "keySource": "env"}`를 반환하고, 첫 화면 질문 3개의 실응답·원문 실측이 표시됩니다.
- 핵심 확인 순서: 첫 화면 **실측 팩트 3개**(43.5% · 4.3곳 · 27.3%) → **`협찬·제휴 표기 원문 가리기`**(기본 켜짐) → 원문 행의 탐지 스니펫·연도 → **`협찬 원문 단독 근거 대조`** → 질문 페이지 `/q/{slug}`의 **운영자용 1차 원문 발행 키트 4종**.
- API 키 발급: <https://www.genrank.com/api-key> (키는 저장소·화면·localStorage에 남지 않고 서버 프록시 `/api/genrank/*`로만 호출).

### GenRank API v2 실제 요청 경로 (앱이 호출하는 5개 라우트 · 공통 `GET`, `Authorization: Bearer grk_…`, `language=ko`)

| # | 실제 요청 경로 | 파라미터 (화이트리스트) | 역할 · 화면에서 쓰는 곳 |
| --- | --- | --- | --- |
| 1 | `GET /api/v2/categories` | `language` · `q`(2–100자) · `limit` | 카테고리 검색 1단계 — 첫 화면 검색창 `원문 걸러내기` → GenRank.com 카테고리 목록 (`app.js` `runLiveSearch`) |
| 2 | `GET /api/v2/categories/{key}/questions` | `language` · `limit` | 카테고리별 질문 목록 + 카테고리 이름 보강 (`category.name_ko`) — 검색 2단계, 실응답 질문의 카테고리명(`resolveCategoryNames`). v1.6 스크리닝도 이 경로로 소비자 질문 후보를 얻음 |
| 3 | `GET /api/v2/questions/{slug}/results` | `language` · `week`(전주 `week_start`, 선택) | 질문별 6개 AI 답변·엔티티·인용 원문 — 첫 화면 실응답 질문 3개, 스크리닝 실측, 보고서 분석, `?week=` 직전 측정 주 스냅샷 |
| 4 | `GET /api/v2/runs` | `language` · `weeks` | 완료(`completed`)·전국(`national`) 측정 주 목록 — 보고서·첫 화면 `새 측정 주 확인` 버튼(새 `week_start`면 `x-citationlens-refresh: 1`로 캐시 우회 강제 갱신) |
| 5 | `GET /api/v2/sources` | `language` · `limit` | 이번 주 전체 출처 지수 기준선(유형별 비중·상위 도메인) — `05 출처 유형 구성` 대조표, 첫 화면 우측 `측정 주` 요약 |

- 보조: `GET /api/v2/models` — API 키 연결 검증(`POST /api/key`) 1회. 프록시는 위 경로만 허용(`server.js` `ALLOWED_ROUTES`·`buildUpstreamQuery` 화이트리스트)하고, 서버 메모리에서 `https://www.genrank.com/api/v2/*`로 전달합니다.
- 응답을 5분 서버 캐시(`X-CitationLens-Cache: HIT/MISS/STALE`)에 두고, `/runs`와 `x-citationlens-refresh: 1` 요청은 캐시를 우회합니다.
- 원문 실측 서버 엔드포인트: `POST /api/source-audit` — 상위 인용 URL 최대 8곳을 실제로 열어(URL당 5초·128KB·동시 4·SSRF 사설 IP 차단) 협찬·제휴 표기·발행 연도·JSON-LD·수치 표·canonical·meta·질문형 제목을 추출합니다. **네이버 블로그 PC 주소(`blog.naver.com/{id}/{no}`)는 SSRF 검사 뒤 `m.blog.naver.com/{id}/{no}`로 바꿔 조회**합니다(`naverMobileUrl`).

---

## v1.6 핵심 — 「협찬 빼고 보세요」 프레임 전환

### 1) 실측 스크리닝 (숫자는 지어내지 않고 이 스크립트의 응답만 사용)

- `monetization/_work_citation/screen_v16.js` — GenRank API v2 `/categories/{key}/questions` → `/questions/{slug}/results`로 소비자 구매 직결 카테고리(비타민·영양제 / 공기청정기·냉난방 가전 / 소형 주방가전 / 대형 가전 / 뷰티 디바이스 / 구강 케어 / 웨어러블 / 건강 측정기기 / 가전 렌탈 …) 후보 **32회 실측**(중복 포함) → 상위 인용 8곳을 실제 HTTP로 열어(블로그는 `m.blog.naver.com` 치환) 확장 파서로 협찬·제휴 표기 1군 패턴·연도·HTTP 상태를 셈.
- 선택 기준: ① HTTP 200 + 본문 500자 이상 열람 **5/8(62.5%) 이상** ② 협찬·제휴 표기 **2곳 이상** ③ **서로 다른 카테고리 1개씩**.
- 최종 고정 3질문 (`demo-data.js` `order`·`audits`·`screening`):

| 질문 | 카테고리 | 열어 본 원문 | 정상 열람 | 협찬·제휴 표기 | 2년 넘은 글 | 깨끗한 원문 | 단독 근거 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 종합비타민 브랜드 추천해 줘 (`health-vitamins-best-multivitamin-2`) | 비타민 및 영양제 (`products-health-vitamins`) | 8곳 | 7곳(iframe 1 제외) | 3곳 | 2/6곳 | 4곳 | 1건(종근당건강) |
| 5만원 이하 가성비 에어프라이어 추천해 줘 (`home-appliances-small-transactional-air-fryer`) | 소형 주방가전 (`products-home-appliances-small`) | 8곳 | 8곳 | 5곳 | 2/8곳 | 3곳 | 2건(홈플래닛 2L · Munjjing 18L) |
| 피부 진정에 좋은 마스크팩 추천해 줘 (`beauty-masks-best-general-2`) | 뷰티 및 퍼스널케어 (`products-beauty`) | 8곳 | 8곳 | 2곳 | 2/8곳 | 6곳 | 0건(비협찬 원문에도 등장) |
| **합계** | 3개 카테고리 | **24곳** | **23곳** | **10곳(43.5%)** | **6/22곳(27.3%)** | **13곳 → 질문당 평균 4.3곳** | 3건 |

- **플랜 B 자동 전환**: 협찬·제휴 탐지가 합계 0~1곳이면 팩트 ① 문구가 “열어 본 인용 원문 N곳 중 광고·제휴 또는 2년 넘은 옛날 글이 X곳(Y%)입니다”로 바뀝니다(`aggregateSponsor().planB`, `renderSponsorFacts`, `data-plan-b`). 이번 실측은 10곳이라 플랜 B가 아닙니다.

### 2) 확장 파서 — `lens-core.js` `parsePageStructure`

- **1군 확정 협찬 패턴**(`SPONSOR_PATTERNS`): `소정의 원고료/수수료/대가/사례금` · `제공받아 작성/게시/제공` · `원고료·대가·사례금을 받아` · `파트너스/제휴 활동·마케팅` · `쿠팡 파트너스` · `커미션·수수료를 받을/받아` · `협찬을 받아 작성`. 속성·링크: `rel="sponsored"` · `utm_source/medium/campaign/content/term=` · `link.coupang.com`·`coupa.ng`·`partners.coupang.com`·`linkprice.com`·`tenping.kr`.
- **앞뒤 30자 스니펫**(`sponsorSnippetAt`) — 탐지 문구를 포함한 앞 30자·뒤 30자를 그대로 공개(`data-snippet`).
- **뉴스 오탐 제외**(`SPONSOR_GUARD`): `협찬 논란`·`협찬사 모집`·`요청`·`제안`·`금지`·`규정`·`위반`·`조사`·`문의`·`공모` 등이 주변(±24자)에 있는 `협찬 받아 작성` 류는 세지 않음.
- **부정 문맥 제외**(`SPONSOR_NEG`): “광고·협찬·쿠팡파트너스 링크 없어요”처럼 없다고 밝힌 문장(±16자에 `없/아니/않/금지/말고/제외`)은 탐지하지 않음.
- **발행 연도 파싱**(`detectYear`): `article:published_time` → JSON-LD `datePublished` → `<time datetime>` → 본문 날짜 표기(`YYYY년 M월 D일`·`YYYY.M.D`) 순. 기준 연도 2026년으로 2년 이상 지난 글(`2024년` 이전)을 `old`로 표시.
- **`blockedReason`**: `BLOCKED_403` · `BLOCKED_429` · `BLOCKED_IFRAME`(네이버 블로그 PC `mainFrame` 껍데기) · `DELETED_404/410` · `SHORT_BODY`(<500자, JS 렌더) · `FETCH_ERROR`(타임아웃·연결 실패). **분모(열어 본 원문) = HTTP 200 + 본문 500자 이상 + iframe 아님**이며 차단·삭제는 따로 셉니다(`auditFlags`·`summarizeSponsor`).
- **협찬 원문 단독 근거 대조**(`soloEvidence`): `responses[].response_text`에서 추천된 항목이 협찬·제휴 원문의 본문·제목에만 등장하고 비협찬 원문에는 없는 경우를 줄 단위 표(추천 항목 · 모델 답변 문장 · 협찬·제휴 원문 · 비협찬 원문)로 보여 줍니다.

### 3) 첫 화면(y=1440×900) — 히어로 · 실측 팩트 3개 · 필터

- 상단 바: `협찬 빼고 보세요` · `측정 주 <time datetime="2026-12-20">2026-12-20</time>` · `GenRank 출처 지수 ↗` · `/design` · `/states` · API 연결 버튼.
- 히어로: 킥커 · **H1** `AI 추천 링크 10개 중 몇 개가 돈 받은 협찬 글일까?` · 한 줄 부제 `AI 추천에 달린 출처 원문을 서버가 직접 열어 공정위 협찬 문구·제휴 링크·2년 넘은 옛날 글을 걸러냅니다.` · **대표 질문 칩 3개** + **질문 선택 드롭다운**(선택 시 `pushState('/q/{slug}')` + SSR 질문 페이지) · 검색창(GenRank API 검색).
- 실측 팩트 스트립(`data-facts-strip`, 가로 1px 헤어라인, 숫자 상자 격자 아님): **팩트 ①** 대가성·제휴 실측률 `직접 열어 본 AI 인용 원문 23곳 중 10곳(43.5%)에서 공정위 협찬 문구 또는 외부 제휴 수익 코드가 확인됐습니다.` · **팩트 ②** `협찬·제휴 표기와 삭제된 링크(404)를 걷어내면, 안심하고 바로 읽을 수 있는 원문은 질문당 평균 4.3곳만 남습니다.` · **팩트 ③** `발행·수정 연도가 확인된 원문 22곳 중 6곳(27.3%)은 작성된 지 2년이 지난 글입니다.` — 각 팩트에 분모 명시 + 질문별 GenRank 딥링크 + `<time datetime="2026-12-20">`.
- 필터 바(`data-filter-bar`): **`[✓] 협찬·제휴 표기 원문 가리기`**(기본 켜짐) · `광고 없는 원문 링크만 묶어 복사` · `다음 주 재측정 알림 (.ics)` · `공유 카드 (/og/{slug}.svg)` · 표시 중 개수(`data-filter-count`).
- 질문 패널 3개(`data-q-panel`): 질문 제목 · 카테고리 칩 · 측정 주 `<time>` · GenRank 질문/카테고리 링크 · 실측 한 줄 → **원문 행 8개**(`data-src-row`: 협찬·제휴 표기 / 광고·협찬 표기 없음 / 차단 상태 · 도메인 · 인용 횟수 · 발행 연도(`<time datetime="YYYY">`) · 탐지 라벨 · 스니펫 · 원문 열기 · GenRank 질문 페이지) → 차단 안내 → **협찬 원문 단독 근거 대조 표** → 버튼 3개.
- 접이식 2단계 **“이 업종 운영자라면? 협찬 글 이기는 1차 원문 발행 키트”**(`data-operator-kit`): 질문 페이지 `/q/{slug}#kit`의 발행 키트 4종·7열 실측 표로 연결.

### 4) 텍스트만 읽어도 보이게 — 루트 첫 HTML에 직접 렌더링하는 증거

- 첫 HTML 본문: 실측 팩트(위 숫자) · 원문 24행과 스니펫 · 단독 근거 표 · `data-fallback-banners`(BLOCKED_403·TIMEOUT·EMPTY·API_ERROR 폴백 문구) · `<details open data-layout-spec>` 3줄 명세 · `data-og-index`(질문별 `/og/{slug}.svg` 절대 URL) · `data-evidence-index`(디자인·상태·OG) · 운영자 키트 접이식.
- `<head>`: `<link rel="stylesheet" href="/styles/tokens.css">` · `#design-audit-spec` JSON · `#itemlist-jsonld`(`ItemList`, 질문별 `image=https://citation-lens.onrender.com/og/{slug}.svg`) · 질문별 `og:image:width/height=1200/630`·`og:image:type=image/svg+xml`·`og:image:alt`·`twitter:card=summary_large_image`는 `/q/{slug}`에서.
- 질문 페이지 `/q/{slug}`: 맨 위 `data-report-sponsor-top`(실측 요약 + 원문 행 8개 + 단독 근거 표) → 아래 `<details open data-operator-kit-details>` 운영자용 1차 원문 발행 키트(근거 점수·01 원문 실측 표·02 발행 키트 4종·03 렌즈가 찾은 것·04 근거 지도·05 출처 유형·06 인용 범위·07 링크 검증·08 체크리스트·09 브리프·발행 추적).

## 화면 구조 (ASCII 텍스트 와이어프레임)

### 데스크톱 1440×900 첫 뷰포트 (실측 좌표는 테스트가 확인)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ ◉ 협찬 빼고 보세요 │ AI 추천 출처 실측 필터    측정 주 2026-12-20  출처 지수↗ /design /states [API] │
├──────────────────────────────────────────────────────────────────────────────┤
│ 협찬 빼고 보세요 · GENRANK.COM 공개 데이터 2026-52주 · AI 추천 원문 실측        │
│ AI 추천 링크 10개 중 몇 개가 돈 받은                                  [측정 주 2026-12-20] │
│ 협찬 글일까?                                                        열어 본 원문        24 │
│ AI 추천에 달린 출처 원문을 서버가 직접 열어 …                          정상 열람          23 │
│ 대표 질문 3  [종합비타민…] [에어프라이어…] [마스크팩…] (질문 선택 ▼)     협찬·제휴 표기     10 │
│ [질문·키워드 검색 .......................] [원문 걸러내기 →]            2년 넘은 글         6 │
├──────────────────────────────────────────────────────────────────────────────┤
│ 팩트 ① 23곳 중 10곳(43.5%)… │ 팩트 ② 질문당 평균 4.3곳… │ 팩트 ③ 22곳 중 6곳(27.3%)… │
├──────────────────────────────────────────────────────────────────────────────┤
│ [✓] 협찬·제휴 표기 원문 가리기   표시 중 — 전체 24 · 협찬·제휴 10 숨김  [복사][.ics][공유 카드] │
├──────────────────────────────────────────────────────────────────────────────┤
│ ① 종합비타민 브랜드 추천해 줘  · 원문 8행(스니펫·연도·원문 열기·GenRank) · 단독 근거 대조 │
│ ② 5만원 이하 가성비 에어프라이어 추천해 줘  · …                                  │
│ ③ 피부 진정에 좋은 마스크팩 추천해 줘  · …                                      │
└──────────────────────────────────────────────────────────────────────────────┘
```

### 모바일 390×844 (375px 기준 단일 열)

```
┌────────────────────────────┐
│ ◉ 협찬 빼고 보세요   [API]  │
│ AI 추천 링크 10개 중 몇 개가 │
│ 돈 받은 협찬 글일까?         │
│ [질문 선택 ▼]               │
│ [검색 ..........] [→]       │
│ ┌ 팩트 ① ─────────────┐ │
│ ├ 팩트 ② ─────────────┤ │
│ └ 팩트 ③ ─────────────┘ │
│ [✓] 협찬·제휴 표기 원문 가리기 │
│ [광고 없는 원문 링크만 복사]   │
│ [다음 주 재측정 알림 (.ics)]   │
│ 질문 1 ─ 원문 행 8 (1열 스택) │
│ 단독 근거 대조 표 (내부 스크롤) │
└────────────────────────────┘
```

- CSS 그리드: `.hero { grid-template-columns: minmax(0,1.55fr) minmax(250px,.72fr) }`, `.facts-strip { grid-template-columns: repeat(3, minmax(0,1fr)) }`, `@media (max-width:1020px)`에서 히어로·팩트 1열, `@media (max-width:760px)`에서 칩·버튼 세로 스택·`.solo-table` 내부 가로 스크롤(640px), `@media (max-width:640px)`에서 터치 44px·버튼 전체 폭, `@media (max-width:420px)`에서 H1 축소.

## 디자인 시스템 & 반응형 (텍스트 명세)

- **콘셉트**: 에디토리얼 포렌식 인쇄물 — 종이 바탕 위 잉크 활자와 주홍 표시. 토큰은 `styles/tokens.css`에 분리(hex 그대로).
- **컬러 토큰**(WCAG 대비): `--paper #F2EEE5` · `--paper-2 #E9E3D5` · `--paper-3 #FAF7F1` · `--ink #191C1D`(**14.80:1**) · `--ink-2 #34393B`(10.11:1) · `--muted #6D6759`(4.86:1) · `--accent #C94A26` · `--accent-dark #9C3517`(6.18:1) · `--accent-light #F08A62`(어두운 면 6.95:1) · `--rule #CFC6B5`.
- **타이포**: 제목 세리프(`Noto Serif CJK KR` 등 시스템 스택) · 수치·라벨 모노(`Noto Sans Mono CJK KR`) · 본문 산세리프(`Pretendard`·`Noto Sans KR`). 웹폰트 요청 0건.
- **브레이크포인트 실제 전환**: 1280px 본문 최대 1180px · ≤1020px 히어로·팩트 1열 · ≤760px 검색창 세로 스택·칩·버튼 스택 · ≤640px(390×844) 1단·터치 44px·fact 패딩 축소 · ≤420px H1 2.05rem.
- **검증**: 390×844에서 `documentElement.scrollWidth − innerWidth ≤ 0`(가로 넘침 0), 넓은 표(`.solo-table`·`.matrix-wrap`)는 내부 가로 스크롤, 1440×900 첫 뷰포트에 히어로·실측 팩트·필터(테스트가 y 좌표 확인).
- **걷어낸 것**: 그라데이션 0건 · `backdrop-filter` 0건 · 왼쪽 색 띠 카드 0건(위쪽 괘선으로 대체) · 이모지 0개 · 웹폰트 0건 · 둥근 모서리 남발 0건.
- **UI 문구 금지어 0건**(테스트 확인): 10개 금지어(목록은 `tests/verify.py` `FORBIDDEN_WORDS`)를 `lens-core.js`·`app.js`·`server.js`·`index.html`·`style.css`·`README.md`에서 0건 검사 — 외부 원문 제목·스니펫 등 인용 데이터는 원문 그대로.

## 1. 무엇을 하는 서비스인가

- **소비자**: AI 추천을 보고 결제·예약하기 직전, 답에 달린 출처 링크 3개를 직접 열어 보는 2040 실속 소비자. 질문 하나를 고르면 AI 추천에 인용된 원문 8곳을 서버가 실제로 열어 협찬·제휴 표기·연도·차단 상태를 보여 주고, 협찬·제휴 표기 원문을 기본으로 가립니다.
- **운영자(2단계)**: 같은 질문 페이지 아래 접이식에서 협찬 글을 이기는 **1차 원문 발행 키트 4종**(FAQPage JSON-LD · 팩트시트 Markdown · 편집자 체크리스트 · 게시용 HTML 블록)과 원문 구조 7열 실측 표·다음 주 월요일 인용 추적(.ics)을 제공합니다.
- **독창성 포인트**: 인용 출처의 개수·비중이 아니라 **원문 본문 안의 대가성 문구와 제휴 링크 코드를 앞뒤 30자 스니펫으로 증거 제시**하고, `response_text` 추천 항목이 협찬 원문에만 등장하는지 대조합니다.

## 2. 체험(데모) 모드 데이터

- `demo-data.js`: GenRank API v2 실응답(측정 주 2026-12-20 · 2026-52주 · 방법론 v7.2) 3질문(`questions`) + 상위 인용 8곳 실측(`audits`, 2026-12-23, `textSample` 2,000자 포함) + 전주 스냅샷(`prevSnapshots`, `week=2026-12-13`, 방법론 v7.1) + 스크리닝 기록(`screening`).
- API 키를 연결하면 첫 화면 질문 3개와 질문 페이지가 GenRank API v2 실응답으로 갱신되고, `POST /api/source-audit`가 원문을 실시간 재실측합니다.

## 3. 지표 산식 (GenRank.com 점수와 무관한 자체 지표)

- **근거 점수**(0–100): 답변 중 출처 인용 비율(15) + 출처 다양성(20) + 1차 출처 비중(25) + 복수 답변 인용 출처 비율(20) + 최다 출처 비중 완화(15). `analyze()` `metrics.score`.
- **협찬·제휴 실측률** = 탐지 원문 M ÷ (HTTP 200 + 본문 500자 이상 판독 원문 N). 차단(403/429/iframe)·삭제(404/410)는 분모 제외·별도 표시.
- **깨끗한 원문 수** = N − M − 삭제(404/410). 질문당 평균 = 합계 ÷ 질문 수.
- **작성 연도 노후도** = 2년 이상 지난 원문 ÷ 연도가 파싱된 원문(기준 연도 2026년).
- **플랜 B** = M ≤ 1일 때 `(협찬·제휴 또는 2년 넘은 글) ÷ N` 합산 비율로 팩트 ① 자동 전환.
- 한 질문의 수치는 답변 표본이 적어 방향성으로만 읽어야 합니다. GenRank.com의 공식 발표나 보증이 아니며 순위·브랜드를 평가·보증하지 않습니다.

## 4. 안정성·보안

- 상태 분기: `EMPTY` · `TIMEOUT`(원문 7초/aclient 15초/서버 18초→504) · `API_ERROR`(502/503) · `BLOCKED_403`(403·429·iframe·404) · `AUDIT_FAILED` — `/states`에서 실제 앱과 같은 클래스·`data-error-code`·다시 시도로 미리 보기.
- 키: `GENRANK_API_KEY`는 서버 환경변수/메모리에만. 프록시 화이트리스트(`ALLOWED_ROUTES`)·응답 5분 캐시·`x-citationlens-refresh` 캐시 우회.
- 원문 실측: SSRF 방지(`validatePublicUrl` — localhost·사설 IP·`.internal`·DNS 재확인 차단, 리다이렉트마다 재검사), URL당 5초·128KB·동시 4·10분 캐시. `m.blog.naver.com` 치환은 SSRF 검사 뒤 수행.
- 테스트: `tests/verify.py`가 서버·API·SSR·데스크톱 1440×900·모바일 390×844·file://·모의 GenRank 실시간 흐름·협찬 탐지/오탐 제외·금지어 0·OG·폴백·.ics·필터를 검사합니다.

## 5. 폴더 구조

```
monetization/genrank-citation-lens/
├── server.js          Node 18+ 무의존성 서버 — SSR·OG SVG·GenRank 프록시·/api/source-audit·/states·/design
├── lens-core.js       분석 엔진 & 공용 렌더러(브라우저·Node 공용) — parsePageStructure·detectSponsor·soloEvidence·renderLanding·renderReport
├── app.js             라우터·필터·복사·.ics·실시간 검색·원문 재실측·발행 키트·추적
├── demo-data.js       실측 스크리닝 스냅샷 3질문 + audits 24곳 + prevSnapshots + screening
├── index.html         첫 HTML 템플릿(design-audit-spec·ItemList JSON-LD·initial-questions-json)
├── style.css          레이아웃·컴포넌트(v1.6 블록 포함)
├── styles/tokens.css  디자인 토큰(:root)
├── tests/verify.py    E2E 검사 스크립트
└── docs/              SUBMISSION.md · screenshots/ · live-v15-result.json · verify-result.json · demo-video/
```

## 6. 배포 안내

- Render Web Service `srv-dckv1oe1egvs73buneng` (Singapore, 무료 플랜, Root Directory `citation-lens`, Build `node --check server.js`, Start `node server.js`, 환경변수 `GENRANK_API_KEY`). Public Git Repository 연결이라 push만으로는 자동 배포되지 않음 → API `POST /v1/services/{id}/deploys`(vault `RENDER_API_KEY`).
- 무료 인스턴스 절전 방지: 작업 공간 scheduled action `scheduled-actions/🌐-citation-lens-배포-깨어-있기`(5분 간격 `/api/status`).
- 제출용 커밋: `citation-lens` 고아 브랜치 단일 커밋(파일 동일) + `main` 푸시.

## 7. 공모전 제출 현황

- GenRank.com 개발 트랙 · 참가 번호 0378 · 마감 2027-01-11 23:59 KST.
- 7차 59.6 / 80 (최고 기록). v1.6은 8차 제출용입니다. 상세 기록은 `docs/SUBMISSION.md`.

## 8. 제작·데이터 고지

- 데이터·출처 표기는 GenRank.com 공개 API v2와 공개 페이지(2026-52주 · 방법론 v7.2 · 측정 주 2026-12-20) 기준입니다. 외부 코드·이미지·음악·폰트 파일 없음(시스템 폰트만 사용).
- 인용 원문의 제목·스니펫·문장은 원문에 적힌 그대로 보여 주는 증거이며, 본 서비스의 문구가 아닙니다.
