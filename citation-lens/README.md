# Citation Lens — 1차 근거 발행 스튜디오 (Primary Source Publishing Studio)

> **GenRank.com 개발 트랙 공모전 출품작 — v1.5**
> 질문 하나로 AI 답변의 **인용 원문을 실제로 열어(HTTP/HTML)** JSON-LD·수치 표(`<table>`)·canonical을 점검하고, GenRank 인용 데이터와 교차해 **AI가 참조할 1차 근거 빈틈(Opportunity)**을 짚은 뒤, 버튼 한 번으로 **FAQPage JSON-LD · 팩트시트 Markdown · 편집자 체크리스트 · 게시용 HTML 블록** 4종 발행 키트를 생성·복사·다운로드하는 웹 앱입니다.
>
> **공개 배포** <https://citation-lens.onrender.com> · **정적 체험판** <https://wonjin990101-afk.github.io/won.jin/citation-lens/> · **시연 영상(1:56)** <https://youtu.be/T6kw-kn46Tw>

## Quick Start (먼저 실행하기)

```bash
# 1) 로컬 실행 — Node.js 18+, 외부 패키지 0개 (npm install 불필요)
cd monetization/genrank-citation-lens
node server.js                       # → http://localhost:8787 (체험 모드 스냅샷 3문항 + 사전 점검 스냅샷)

# 2) GenRank API 키 설정 — 배포 서버처럼 실응답으로 동작
GENRANK_API_KEY=grk_... node server.js   # 또는 화면 상단 '체험 모드 · API 연결'에서 키 입력(서버 메모리에만 보관)

# 3) E2E 테스트 (Playwright Chromium 필요)
python3 tests/verify.py              # 170개 검사 — 데스크톱·모바일 390·file://·모의 GenRank 실시간 흐름·동적 OG SVG·.ics 추적·v1.5 첫 화면/실증/키트04
```

- **배포본 첫 화면은 서버 환경변수 `GENRANK_API_KEY`로 GenRank API v2를 실시간 호출**합니다. `GET /api/status`가 `{"connected": true, "keySource": "env"}`를 반환하고, 첫 화면 질문 3개와 보고서가 그 실응답으로 만들어집니다.
- 핵심 확인 순서: 첫 화면의 **`공략 가능 빈틈`** 배지 → **`발행 키트 바로 열기 →`** → 보고서 **01 발행 기회**(원문 구조 점검 표 + 빈틈 목록) → **02 1차 근거 발행 키트**(복사·`.json`/`.md` 다운로드).
- API 키 발급: <https://www.genrank.com/api-key> (키는 저장소·화면·localStorage에 남지 않고 서버 프록시 `/api/genrank/*`로만 호출).

### GenRank API v2 실제 요청 경로 (앱이 호출하는 5개 라우트 · 공통 `GET`, `Authorization: Bearer grk_…`, `language=ko`)

| # | 실제 요청 경로 | 파라미터 (화이트리스트) | 역할 · 화면에서 쓰는 곳 |
| --- | --- | --- | --- |
| 1 | `GET /api/v2/categories` | `language` · `q`(2–100자) · `limit` | 카테고리 검색 1단계 — 첫 화면 검색창 `빈틈 찾기` → GenRank.com 카테고리 목록 (`app.js` `runLiveSearch`) |
| 2 | `GET /api/v2/categories/{key}/questions` | `language` · `limit` | 카테고리별 질문 목록 + 카테고리 이름 보강 (`category.name_ko`) — 검색 2단계, 첫 화면 실응답 질문의 카테고리명(`resolveCategoryNames`) |
| 3 | `GET /api/v2/questions/{slug}/results` | `language` · `week`(전주 `week_start`, 선택) | 질문별 6개 AI 답변·엔티티·인용 원문 — 첫 화면 실응답 질문 3개, 보고서 분석, `?week=` 직전 측정 주 스냅샷(주간 변화 프리뷰) |
| 4 | `GET /api/v2/runs` | `language` · `weeks` | 완료(`completed`)·전국(`national`) 측정 주 목록 — 보고서·첫 화면 `새 측정 주 확인` 버튼(새 `week_start`면 `x-citationlens-refresh: 1`로 캐시 우회 강제 갱신) |
| 5 | `GET /api/v2/sources` | `language` · `limit` | 이번 주 전체 출처 지수 기준선(유형별 비중·상위 도메인) — `05 출처 유형 구성` 비교표, 첫 화면 우측 `이번 주 출처 지수` |

- 보조: `GET /api/v2/models` — API 키 연결 검증(`POST /api/key`) 1회. 프록시는 위 경로만 허용(`server.js` `ALLOWED_ROUTES`·`buildUpstreamQuery` 화이트리스트)하고, 서버 메모리에서 `https://www.genrank.com/api/v2/*`로 전달합니다.
- 응답을 5분 서버 캐시(`X-CitationLens-Cache: HIT/MISS/STALE`)에 두고, `/runs`와 `x-citationlens-refresh: 1` 요청은 캐시를 우회합니다.

---

## v1.5 핵심 — 7차 보강 (첫 화면 재배치 · 원문 구조 실증 · 게시용 HTML 블록 · /states · /design)

### 1) 첫 화면: 설명 문단 대신 검색·질문이 먼저, 바로 아래 ‘재방문 배너’
- v1.4까지 히어로에 ‘누가, 어느 순간에’ 박스 + 2단 설명 문단(`.lede`) + 공략 기회 콜아웃이 검색창 위에 길게 놓여 있었습니다. v1.5는 **히어로 = 킥커 + H1 + 한 줄 부제 + 검색창(`form.search`) + 추천 검색어 칩**만 두고, `.who-when`·`.lede`·공략 기회 콜아웃은 질문 목록 **아래 `#about` 섹션**으로 내렸습니다. 1440×900 첫 뷰포트 안에 검색창과 첫 질문 행이 함께 들어옵니다.
- 검색창 바로 아래 **재방문 배너 `.revisit-bar`** — “다시 오면 달라지는 것”: ① 이번 주(2026-52) 전주(2026-12-13) 대비 근거 점수 변화(예: `54→62(▲8) · 49→53(▲4) · 56→73(▲17) — 3개 상승 질문`) ② 다음 측정 주 `2026-12-27(일)` 측정 → **`2026-12-28(월) 09:00 KST`** 재측정 알림 `.ics` + **D-day 배지(`D-5`)** ③ ‘내 도메인 신규 인용·빈틈 해소 자동 비교’ 안내 ④ `질문 고르고 발행 추적 시작 →`.
- 즉 재방문 이유가 ‘추적 기능 안’이 아니라 **첫 화면 첫 눈높이**에 문장·날짜·D-day로 표시됩니다.

### 2) 원문 구조 실증(`[data-evidence-card]`) — “이 서비스라서 알 수 있었던 것”
- 보고서 01 발행 기회 최상단 — **GenRank 인용 횟수 × 실제 HTTP 구조 점검**을 가중해 새 사실을 문장으로: 치과 질문 `열어 본 상위 인용 7곳에 걸린 인용 12건 중 FAQPage JSON-LD가 있는 원문에 걸린 인용은 2건(17%)뿐 — 5건(42%)은 JSON-LD가 전혀 없는 원문에서 나왔습니다.` 3문항 합계 `35건 중 4건(11%) · JSON-LD 자체가 없는 원문 20건(57%)`.
- 문장 아래 **원문별 근거 목록**: ① FAQPage JSON-LD 보유 1곳 `brandatlas.co.kr (인용 2건)` ② JSON-LD 자체가 0인 원문 3곳 `blog.naver.com · youtube.com · mirnetwork.co.kr` ③ **같은 H1 문구를 중복 게시한 원문 2곳** `guro-ud.co.kr · udc-bg.kr — “30년 이상, 전국 105개 지점…”` ④ 수치 표 2곳·질문형 제목 1곳·FAQPage+표+질문형 제목 모두 보유 1곳 ⑤ 자동 요청을 거부해 열지 못한 원문(429 등).
- 원문 구조 점검 표에 **`질문형 제목` 열**과 **`H1` 줄**을 추가해 7열(인용 원문·HTTP·JSON-LD·수치 표·canonical·meta description·질문형 제목)로 확장, 각 행에 `data-audit-url/faq/table/qh/canonical/meta/cited` 속성.

### 3) 발행 키트 04 — 게시용 HTML 블록
- 공식 페이지 본문에 그대로 붙이는 단일 `<section class="primary-fact">` 블록: 질문형 `<h3>` 제목 · `<table>` 핵심 기준표 · FAQ 문단 · `<script type="application/ld+json">` FAQPage 까지. 복사·`.html` 다운로드(`citation-lens-publish-block-{slug}.html`). 키트는 **4종**(01 FAQPage JSON-LD · 02 팩트시트 Markdown · 03 편집자 체크리스트 · 04 게시용 HTML 블록).

### 4) 상태 화면 미리보기 `/states` · 디자인 사양 `/design` (첫 HTML 푸터 링크)
- **`/states`** — 느린 응답(10초 초과 `.loading-slow`) · 빈 결과(`EMPTY`) · 응답 시간 초과(`TIMEOUT`) · 429 `RATE_LIMITED` · 502 `UPSTREAM_ERROR` · 503 `UNAVAILABLE` · 검색 0건(`.lr-empty`) · `AUDIT_FAILED` 8가지를 실제 앱과 같은 클래스·문구·`data-error-code`·다시 시도로 렌더링.
- **`/design`** — 컬러 토큰 10개 스와치(실제 hex·WCAG 대비 14.80:1/10.11:1/4.86:1/6.18:1/6.95:1) · 타이포 샘플 · 브레이크포인트 1020/760/640/420 실제 전환 표 · ‘흔한 AI 디자인 체크리스트’.
- **디자인에서 걷어낸 흔한 패턴**: `style.css` **그라데이션 0건**(빈 막대도 점선 테두리로 대체), **왼쪽 색 띠 카드 0건**(`.who-when`·`.opp-callout`·`.week-preview`·`.kit-lead`·`.track-panel`의 border-left 강조를 위쪽 굵은 괘선 border-top으로 변경), backdrop-filter 0건, 이모지 0개, 웹폰트 0건, border-radius는 2px·원형·검색어 칩뿐.

### 5) 첫 HTML(SSR)에 GenRank API 실응답 3질문
- 키가 있는 서버에서는 첫 HTML을 그릴 때 서버가 GenRank API v2 `/questions/{slug}/results`를 직접 호출(3질문 병렬 4초 제한 · 2분 메모리 캐시 · 실패 시 체험 스냅샷 폴백)해 **첫 HTML에 `GenRank API 실응답 · 측정 주 … · 3개 질문`·질문별 실수치·`q-badge-live` 배지**를 넣습니다. 실패해도 체험 스냅샷으로 정상 응답합니다.

### 6) 테스트 170/170
`tests/verify.py`에 v1.5 신규 검사를 추가했습니다: 첫 화면 순서·첫 뷰포트 검색/첫 질문 노출·재방문 배너(D-day)·가중 인용 실증 문장·원문별 근거 목록·7열 점검 표+H1·`data-audit-*` 속성·키트 04 복사/다운로드·`/states` 8상태·`/design` 토큰·`style.css` 그라데이션/왼쪽 띠 0건·SSR 첫 HTML v1.5.

---

## v1.4 핵심 — 6차 보강 (재방문 루프 · 동적 OG · 데이터 옆 링크 · 공략 기회 수치)

### 1) 발행 완료 체크 → 다음 주 월요일 인용 반영 추적 (재방문 루프)

- 첫 화면 질문 행과 보고서 상단(`#track`)에 **`발행 완료 · 다음 주 추적`** 버튼이 있습니다. 누르면 발행일(KST)·기준 측정 주(`weekStart`)·기준 스냅샷(근거 점검 점수·1차 출처·공백)·원문 구조 점검 기준치(`withFaq`·`withTable`)·선택 입력한 **타겟 도메인**(정규화)이 `localStorage(cl_published_v1)`에 저장됩니다.
- 저장 즉시 **`다음 주 월요일 알림 .ics 내려받기`** 버튼이 나타납니다. `GET /og/{slug}.svg`와 같은 무의존성 생성기 `Core.buildTrackingIcs()`가 다음 측정 주 월요일(측정 주 `week_start` + 8일, 예: 2026-12-20 → **2026-12-28(월) 09:00 KST = `DTSTART:20261228T000000Z`**)에 시작하는 `VEVENT`(매주 월요일 4회 `RRULE:FREQ=WEEKLY;BYDAY=MO;COUNT=4`, 15분 전 `VALARM`, 질문 URL·발행일·타겟 도메인 `DESCRIPTION`)를 `.ics`(`text/calendar`)로 내려줍니다.
- **다음 측정 주에 다시 오면** 발행 시점 기준점과 지금 측정 주를 자동 비교합니다(`#track [data-track-diff][data-track-status="new-week"]`): ① **내 도메인 신규 인용 여부**(`brandatlas.co.kr 신규 인용 2건 ✓` — 이전 인용 0건 → 지금 2건) ② **빈틈 해소 여부**(1차 출처 공백 3종→2종 (1종 해소) · FAQPage JSON-LD 보유 원문 0→1곳) ③ 점수·1차 출처·공백·FAQPage JSON-LD·수치 표 변화 행. 첫 화면 `발행 완료 · 다음 주 월요일 인용 반영 추적` 섹션에도 같은 상태가 표시됩니다.
- 같은 측정 주에는 `다음 측정 주 2026-12-28(월) 알림 대기 중` 문구로 지금 공백·FAQPage 수치를 보여 주고, 새 측정 주가 오면 자동으로 비교가 켜집니다.

### 2) 공략 기회 수치 콜아웃 (첫 화면·보고서 상단)

- 첫 화면 히어로: **`상위 인용 원문 24곳 중 21곳(87.5%)이 FAQPage JSON-LD 미보유 · 수치 표 미보유 20곳 — 지금 1차 근거를 발행하면 구조화 데이터 기준 즉시 상위권 공략 가능`** (`demo-data.js` `audits`의 사전 점검 스냅샷에서 매번 계산).
- 보고서 상단: 질문별 실제 수치 — 예: **`상위 인용 8곳 중 7곳(87.5%)이 FAQPage JSON-LD 미보유`**, 열린 7곳 기준 FAQPage JSON-LD 보유 1곳·수치 표 보유 2곳·1차 출처 공백 2종·공략 가능 빈틈 6개·근거 점검 점수 62/100.
- 문구: **`공략 기회 수치 · 실시간 원문 HTML 구조 추출 × GenRank 인용 교차 기반 1차 근거 발행 스튜디오`** — 단순 출처 감사가 아니라 ‘실시간 원문 HTML 구조 추출 × GenRank 인용 교차 기반 1차 근거 발행 스튜디오’임을 첫 화면과 보고서에서 먼저 알립니다.

### 3) 모든 핵심 데이터 수치 바로 옆 GenRank.com 클릭 링크

`Core.dataLinks()`가 **`GenRank 질문 원문 ↗`**·**`카테고리 순위 ↗`** 링크(`<a class="data-genrank-link" data-data-links>`)를 다음 수치 블록 **바로 옆**에 붙입니다(SSR 첫 HTML에도 동일):

| 위치 | 셀렉터 | 링크 수 |
| --- | --- | --- |
| 첫 화면 질문 카드 — 인용·출처·근거 점수 메타 줄 바로 아래 (`수치 출처: GenRank.com`) | `[data-demo-row] .q-data-row a.data-genrank-link` | 질문당 2개 × 3행 = 6 |
| 보고서 요약(verdict) 수치 통계 아래 | `.verdict .verdict-datalinks a.data-genrank-link` | 2 |
| 01 원문 구조 점검 요약 수치 줄 아래 | `[data-audit-panel] .audit-links a.data-genrank-link` | 2 |
| 02 발행 키트 요약(`kit-lead`) 바로 옆 | `.kit-lead .kit-links a.data-genrank-link` | 2 |
| 03 렌즈가 찾은 것 · 05 출처 유형 구성 · 06 출처별 인용 범위(출처 도메인 목록) 섹션 머리 | `.sec-head a.data-genrank-link` | 섹션당 2 |
| 보고서 상단 공략 기회 수치 콜아웃 · 발행 추적 패널 | `.opp-callout .oc-links`, `.track-links` | 각 2 |

### 4) 질문별 동적 공유 이미지 `GET /og/{slug}.svg`

- `server.js`의 `ogCardSvg(slug)`가 1200×630 `image/svg+xml` 카드를 즉석 생성합니다: 질문 제목(자동 줄바꿈)·측정 주(`2026-52주 · 측정 주 2026-12-20 · 방법론 v7.2`)·근거 점검 점수 배지(`62 C+`)·공략 기회 수치(`상위 인용 8곳 중 7곳(87.5%)이 FAQPage JSON-LD 미보유 · 수치 표 미보유 6곳`)·공략 가능 빈틈 수·질문 URL. 체험 질문 3개는 각자 다른 수치, 없는 슬러그는 200 일반 카드.
- SSR `/q/{slug}` HTML의 `og:image`·`twitter:image`는 **절대 URL `https://citation-lens.onrender.com/og/{slug}.svg`**(로컬·테스트에서는 그 서버 origin + `/og/{slug}.svg`)를 가리킵니다. 클라이언트 라우팅에서도 `updateReportMeta()`가 같은 값으로 맞춥니다. 첫 화면 `/`은 기존 `og.png`.

### 5) 테스트

`tests/verify.py`가 `/og/{slug}.svg`(200·`image/svg+xml`·제목/측정 주/점수/공략 기회 문구·슬러그별 차이·일반 카드) · SSR `og:image`/`twitter:image` 절대 URL · 발행 완료 저장·타겟 도메인 정규화·`.ics` 다운로드(`DTSTART:20261228T000000Z`·`RRULE`·`VALARM`) · 새 측정 주 비교(내 도메인 신규 인용·빈틈 해소) · 데이터 옆 GenRank 링크(첫 화면·보고서·SSR) · 공략 기회 수치 콜아웃 · README(API 경로 표·ASCII 와이어프레임)를 추가 검사합니다.

---

## v1.3 핵심 — ‘1차 근거 발행 스튜디오’로 전환

### 1) 누가, 어느 순간에 여는가 (페르소나 1명 · 1순간)

> **로컬·중소 서비스 콘텐츠 담당자(1인 운영자)가 자사 공식 페이지 대신 제3자 블로그만 AI 답변에 인용되는 걸 발견한 직후, 3분 안에 공식 팩트시트와 FAQ JSON-LD를 뽑아 자사 사이트에 게시하는 순간.**

질문 하나를 열면 ① 상위 인용 원문이 실제로 무엇을 갖췄는지(JSON-LD·수치 표·canonical·meta) 확인하고 → ② 빠진 것을 ‘발행 빈틈’으로 짚고 → ③ 공식 페이지에 붙일 3종 산출물을 바로 만들고 → ④ 게시 후 다음 측정 주에 변화를 확인합니다.

### 2) 실시간 인용 원문 HTTP/HTML 분석 × GenRank 인용 교차 (`POST /api/source-audit`)

- 보고서 01 섹션의 **`원문 구조 다시 점검`** 버튼(또는 처음 여는 질문은 자동)이 상위 인용 URL 최대 8곳을 서버에서 실제 HTTP로 열어(URL당 5초, 동시 4, 128KB까지, SSRF 방지: localhost·사설 IP·리디렉트 대상 차단, 10분 캐시) 다음을 추출합니다.
  - `<script type="application/ld+json">` 개수와 `@type`(FAQPage · Article · Organization …)
  - HTML `<table>` 수치 표 개수
  - `<link rel="canonical">` · `<meta name="description">` · `og:title` · `<h1>` · 질문형 제목(h2~h4) 개수
- 이 구조 점검 결과와 GenRank 인용 데이터(**1차 출처 공백**, 출처 유형 구성, 2개 이상 답변에 등장한 출처, 공식 안내 인용 수)를 교차해 **`공략 가능 빈틈(Opportunity)`** 목록을 만듭니다. 예: `구조화 데이터 빈틈 — 상위 인용 7곳 중 6곳이 FAQPage JSON-LD 없음`, `수치 표 빈틈 — 상위 인용 6곳 모두 <table> 0개`, `1차 출처 빈틈 — 언론·참고자료 인용 0건`, `공식 페이지 빈틈 — 인용의 65%가 기타(업체·개인 사이트)`.
- 체험 질문 3개에는 2026-12-22에 위 엔드포인트로 실제 24개 URL을 열어 추출한 **사전 점검 스냅샷**을 `demo-data.js`에 내장했습니다(실제 페이지의 JSON-LD·표·canonical 유무 그대로). `원문 구조 다시 점검`을 누르면 지금 시점의 실시간 점검으로 바뀝니다. 새 질문(실시간 검색)은 열자마자 자동 점검합니다.

### 3) 1차 근거 발행 키트 3종 — 미리 보기 · 복사 · 파일 다운로드

| 키트 | 산출물 | 내용 | 동작 |
| --- | --- | --- | --- |
| **01** | **FAQPage JSON-LD 스키마 코드** | 질문 + 데이터 기반 Q&A 최대 5개(`질문`, 1차 출처 공백 유형별 질문, 공식 기준표·문의). `<script type="application/ld+json">` 블록 그대로 복사, 순수 `.json` 다운로드 | `FAQPage JSON-LD 복사` · `citation-lens-faq-{slug}.json 내려받기` |
| **02** | **1차 근거 팩트시트 Markdown 초안** | 질문 · GenRank 인용 관찰 · **핵심 기준표(표)** · **빠진 공식 근거 항목 템플릿** · 인용 원문 구조 점검 표 · 출처 | `팩트시트 Markdown 복사` · `citation-lens-factsheet-{slug}.md 내려받기` |
| **03** | **편집자·팀 전달용 실행 체크리스트** | 콘텐츠 책임자(A) · 웹·마케팅 담당자(B: FAQPage JSON-LD 삽입·리치 결과 테스트·canonical·`<table>`·질문형 제목) · 게시 후(C) 체크박스 | `체크리스트 Markdown 복사` · `citation-lens-editor-checklist-{slug}.md 내려받기` |

> 키트의 `[공식 기관·브랜드]`, `[공식 수치]`, `[YYYY-MM-DD]`, `[공식 페이지 URL]` 빈칸은 운영자가 공식 값으로 채워 게시하는 **초안**입니다. GenRank 인용 수치·구조 점검 값은 실제 데이터로 채워져 나옵니다.

### 4) 첫 화면에서 저장 없이 바로

- 질문 행마다 **`공략 가능 빈틈`** 배지(예: `상위 인용 7곳 중 FAQPage JSON-LD 1곳 · 수치 표 2곳 — 상위 인용 7곳 중 6곳이 FAQPage JSON-LD 없음`)와 **`발행 키트 바로 열기 →`** 링크(`/q/{slug}#kit`)가 즉시 보입니다.
- `한 줄 발견`(1차 출처 공백·유형 구성), `주간 변화 프리뷰`(전주 대비), GenRank.com 질문 페이지 URL·링크·카테고리 순위 링크, `저장하고 매주 추적` 버튼도 그대로 유지합니다.

---

## 화면 (스크린샷과 화면 구조 캡션)

### 1) 첫 화면 — 누가·어느 순간에 + 공략 가능 빈틈 + 발행 키트 바로 열기

![첫 화면 뷰포트 — 히어로: "AI가 인용할 1차 근거를, 3분 만에 발행." / '누가, 어느 순간에 여나' 1인 운영자 페르소나 박스 / 검색 입력 '빈틈 찾기' / 추천 검색어 칩 / 우측 '이번 주 출처 지수 2026-52' 표(질문 6,549·받은 답변 39,155·출처를 인용한 답변 36,970·인용 226,399·가장 많이 인용된 출처 5곳)](docs/screenshots/desktop-01-landing-viewport.png)

![첫 화면 전체 — 질문 3행 각각: 제목·메타(카테고리·측정 주·인용·출처·근거 점수·배지)·'한 줄 발견'·'공략 가능 빈틈' 배지(상위 인용 N곳 중 FAQPage JSON-LD n곳 · 수치 표 n곳 — 첫 빈틈)·'주간 변화 프리뷰'·출처 유형 mixbar·하단 GenRank.com 질문 페이지 URL·카테고리 순위·'발행 키트 바로 열기 →'·'저장하고 매주 추적'. 아래 '이렇게 읽습니다' 4항목(01 발행 빈틈 / 02 1차 근거 발행 키트 / 03 근거 지도 / 04 출처 유형 구성·인용 범위)](docs/screenshots/desktop-02-landing-full.png)

![검색 필터 — '치과' 입력 시 1개 질문으로 좁혀짐](docs/screenshots/desktop-03-landing-search.png)

### 2) API 연결 시 첫 화면 — GenRank API 실응답 우선 + 새 측정 주 확인

배포본처럼 `GENRANK_API_KEY`가 연결된 서버에서는 첫 화면 질문 3개를 **GenRank API v2 실응답**(`/questions/{slug}/results`)으로 불러와 분석합니다(12시간 브라우저 캐시, `새로고침`). 전주 스냅샷은 `?week={전주}`로 한 번 받아 `localStorage(cl_prev_v1:{slug})`에 보관하고, `새 측정 주 확인`(`/runs`)으로 최신 완료 주를 확인해 새 주면 강제 갱신(`x-citationlens-refresh: 1`)합니다. 실패하면 체험 스냅샷으로 폴백하고 이유와 `다시 시도` 버튼을 보여 줍니다.

| 실응답 첫 화면 (상태 줄: GenRank API 실응답 · 측정 주 · 새 측정 주 확인 / 새로고침) | 실응답 질문 행 — 한 줄 발견 + 공략 가능 빈틈 + 주간 프리뷰 + GenRank 링크 + 발행 키트 링크 |
| --- | --- |
| ![실응답 첫 화면](docs/screenshots/live-2026-12-22-landing.png) | ![실응답 질문 행](docs/screenshots/live-2026-12-22-featured.png) |

### 3) 보고서 — 요약 → 01 발행 기회(원문 구조 점검) → 02 1차 근거 발행 키트 → 03 렌즈가 찾은 것 …

| 보고서 상단 (근거 점검 점수·요약·`결과 → 다음 행동`·전주 대비 프리뷰) | **01 발행 기회** — 원문 구조 점검 요약·표(JSON-LD/수치 표/canonical/meta)·빈틈 목록(`#opp-list`) |
| --- | --- |
| ![보고서 상단](docs/screenshots/desktop-04-report-top.png) | ![01 발행 기회](docs/screenshots/desktop-17-gap.png) |

**`#opportunity` 섹션 구성**: ① 빠른 이동 4버튼(`공략 가능 빈틈` → `#opp-list` / `발행 키트 열기` → `#kit` / `실무 액션 브리프` 복사 / `원문 링크 검증` → `#linkcheck`), ② **원문 구조 점검 패널** — `인용 원문 8곳 구조 점검 — 열림 7곳 · 실패 1곳 · FAQPage JSON-LD 1곳 · 수치 표 2곳 · canonical 5곳 · meta description 5곳 · 질문형 제목 1곳` + 원문별 표 + `원문 구조 다시 점검` 버튼, ③ **공략 가능 빈틈 목록** — 구조 점검 기준 빈틈과 GenRank 인용 데이터 빈틈(1차 출처 공백 진단: `공백 2종 — 언론 0건 · 참고자료 0건`, 공식 안내 인용 수, 이번 주 전체 출처 지수)을 합쳐 번호순으로 표시, ④ 진단 카드 2장(1차 출처 공백 진단 / 이 질문의 인용 데이터), ⑤ 처방 카드 3장(`근거 공백 보완` · `발행 키트 게시` · `오늘의 실행`), ⑥ `실무 액션 브리프 복사 (Markdown)` · `Slack 형식으로 복사`.

| **02 1차 근거 발행 키트** — 키트 01 FAQPage JSON-LD(코드 미리 보기·복사·.json 다운로드) / 02 팩트시트 Markdown / 03 편집자 체크리스트 | 03 렌즈가 찾은 것 |
| --- | --- |
| ![발행 키트](docs/screenshots/desktop-20-kit.png) | ![렌즈가 찾은 것](docs/screenshots/desktop-06-findings.png) |

실제 배포본에서 `원문 구조 다시 점검`을 실행해 실시간 HTTP 점검으로 갱신된 01 발행 기회 화면과 02 발행 키트 화면입니다(2026-12-22).

### v1.4 새 화면 — 공략 기회 수치 콜아웃 · 발행 완료 → 다음 주 추적 · 질문별 `/og/{slug}.svg`

| 보고서 상단 공략 기회 수치 + 발행 추적 패널(발행 전) | 발행 완료 후 다음 주 비교(새 측정 주 시뮬레이션) | 질문별 동적 OG 카드 `GET /og/{slug}.svg` |
| --- | --- | --- |
| ![발행 추적 전](docs/screenshots/desktop-21-track-before.png) | ![새 측정 주 비교](docs/screenshots/desktop-23-track-new-week.png) | ![질문별 OG 카드](docs/screenshots/og-dental-network-brands-affordable.png) `https://citation-lens.onrender.com/og/dental-network-brands-affordable.svg` (1200×630 SVG — 질문 제목·측정 주·근거 점검 점수 62 C+·상위 인용 8곳 중 7곳(87.5%) FAQPage JSON-LD 미보유·공략 가능 빈틈 6개) |

| 첫 화면 발행 완료 섹션 | 데스크톱 보고서 상단(v1.4) | 모바일 발행 추적 패널 |
| --- | --- | --- |
| ![발행 완료 섹션](docs/screenshots/desktop-24-published-section.png) | ![v1.4 보고서 상단](docs/screenshots/desktop-04-report-top.png) | ![모바일 추적](docs/screenshots/mobile-10-track.png) |

실제 배포본(https://citation-lens.onrender.com, 2026-12-22 14:38 KST, v1.4 main `00b92ac` · Render `dep-dcl0pcfavr4c73e3se6g` live)에서 캡처한 화면입니다.

| 배포본 첫 화면 — 공략 기회 수치 87.5% 콜아웃(실응답 3질문·수치 옆 GenRank 링크·발행 버튼) | 배포본 보고서 상단 — 공략 기회 수치 8곳 중 7곳(87.5%) + 수치 옆 GenRank 링크 | 배포본 발행 완료 → 다음 주 추적 패널(발행됨 · 다음 주 2026-12-28 · .ics 버튼) |
| --- | --- | --- |
| ![배포본 첫 화면 v1.4](docs/screenshots/live-2026-12-22-v14-landing.png) | ![배포본 보고서 상단 v1.4](docs/screenshots/live-2026-12-22-v14-report-top.png) | ![배포본 발행 추적](docs/screenshots/live-2026-12-22-v14-track.png) |

실제 배포본에서 `원문 구조 다시 점검`을 실행해 실시간 HTTP 점검으로 갱신된 01 발행 기회 화면과 02 발행 키트 화면입니다(2026-12-22).

| 배포본 01 발행 기회 — 실시간 원문 구조 점검 | 배포본 02 1차 근거 발행 키트 |
| --- | --- |
| ![배포본 발행 기회](docs/screenshots/live-2026-12-22-gap-live-audit.png) | ![배포본 발행 키트](docs/screenshots/live-2026-12-22-kit.png) |

| 04 근거 지도 (행 펼침: 인용 목록 + 답변 원문) | 05 출처 유형 구성 (이 질문 vs 이번 주 전체 출처 지수) | 06 출처별 인용 범위 (출처 × AI 매트릭스) |
| --- | --- | --- |
| ![근거 지도](docs/screenshots/desktop-05-map-open.png) | ![출처 유형 구성](docs/screenshots/desktop-07-types.png) | ![출처별 인용 범위](docs/screenshots/desktop-08-coverage.png) |

| 07 인용 원문 링크 검증 | 08 인용 전 체크리스트 | 저장한 질문 → 내 기준점 대비 주간 변화 |
| --- | --- | --- |
| ![링크 검증](docs/screenshots/desktop-10-linkcheck.png) | ![체크리스트](docs/screenshots/desktop-09-checklist.png) | ![주간 변화](docs/screenshots/desktop-14-weekly-diff.png) |

> `desktop-15-live-landing.png`·`desktop-18-live-new-week.png`·`desktop-16-rate-limit.png`·`desktop-19-timeout-state.png`·`desktop-13-live-report.png`는 `tests/verify.py`가 모의 GenRank 업스트림으로 검증할 때 캡처한 실시간 흐름 화면입니다(`desktop-18`은 `새 측정 주 확인`으로 2026-12-20 주로 갱신된 직후).

### v1.5 새 화면 — 재방문 배너 · 원문 구조 실증 · 게시용 HTML 키트 · `/states` · `/design` (실제 배포본 2026-12-23)

| 배포본 첫 화면 — 히어로(제목+한 줄 부제+검색창) → 재방문 배너(D-5) → 실응답 질문 | 배포본 보고서 01 — 원문 구조 실증 카드 | 발행 키트 04 게시용 HTML 블록 |
| --- | --- | --- |
| ![v1.5 첫 화면](docs/screenshots/live-2026-12-23-v15-landing.png) | ![원문 구조 실증](docs/screenshots/live-2026-12-23-v15-evidence.png) | ![게시용 HTML 키트](docs/screenshots/live-2026-12-23-v15-kit.png) |

| 배포본 상태 화면 미리보기 `/states` | 배포본 디자인 사양 `/design` | 배포본 모바일 390×844 첫 화면 |
| --- | --- | --- |
| ![상태 화면](docs/screenshots/live-2026-12-23-v15-states.png) | ![디자인 사양](docs/screenshots/live-2026-12-23-v15-design.png) | ![모바일 첫 화면](docs/screenshots/live-2026-12-23-v15-mobile-landing.png) |

실제 배포본 https://citation-lens.onrender.com (2026-12-23 04:40 KST v1.5 main `1894644` → Render `dep-dcld3vmc6qcc73dtq5r0` live). 첫 HTML에 GenRank API 실응답 3질문(`GenRank API 실응답 · 측정 주 2026-12-20 · 3개 질문`, `q-badge-live` 3)이 들어가고, 실응답 기준 재방문 배너 `54→62(▲8) · 49→52(▲3) · 56→50(▼6) — 2개 상승 · 1개 하락 질문` · `D-5`가 표시됩니다. 모바일 390×844 가로 넘침 0·실증 카드·`/states` 8상태·`/design` 토큰 10개 모두 라이브 확인(18/18).

### 4) 모바일 390×844 — 1단 스택 · 가로 넘침 0 · 넓은 표만 내부 스크롤

| 모바일 첫 화면(전체) | 모바일 보고서 상단 | 모바일 01 발행 기회 |
| --- | --- | --- |
| ![모바일 첫 화면](docs/screenshots/mobile-01-landing.png) | ![모바일 보고서](docs/screenshots/mobile-02-report-top.png) | ![모바일 발행 기회](docs/screenshots/mobile-08-gap.png) |

| 모바일 근거 지도(행 펼침) | 모바일 출처별 인용 범위(매트릭스 내부 스크롤) | 모바일 체크리스트 | 모바일 발행 키트(키트 카드 1단·코드 미리 보기) |
| --- | --- | --- | --- |
| ![모바일 근거 지도](docs/screenshots/mobile-04-map-open.png) | ![모바일 출처별 인용 범위](docs/screenshots/mobile-05-coverage.png) | ![모바일 체크리스트](docs/screenshots/mobile-07-checklist.png) | ![모바일 발행 키트](docs/screenshots/mobile-09-kit.png) |

> 스크린샷은 `tests/verify.py`(Playwright E2E, **170개 검사**)가 실제 화면을 캡처해 `docs/screenshots/`에 갱신합니다. 1440×900 데스크톱과 390×844 모바일(+2x), `file://` 체험 모드, 모의 GenRank 업스트림 실시간 흐름(429·빈 결과·502·503·타임아웃·새 측정 주)을 포함합니다.

---

## 디자인 시스템 & 반응형 (텍스트 명세 · AI 심사위원용)

### ASCII 텍스트 와이어프레임 — 데스크톱 1280px (실제 CSS 그리드 순서 그대로)

```
┌──────────────────────────────────────────────────────────────────────────────────────────┐ 1280px 뷰포트
│ topbar 56px  [■ Citation Lens · 1차 근거 발행 스튜디오]      [GenRank.com ↗] [● 체험 모드·API 연결] │  position:sticky, 1fr auto
├──────────────────────────────────────────────────────────────────────────────────────────┤
│ main.landing  max-width:1180px, padding:0 clamp(18px,3.2vw,40px)                            │
│ ┌────────────────────────────────────────────────────┐ ┌────────────────────────────────┐ │
│ │ .hero  display:grid; grid-template-columns:1.55fr .72fr; gap:48px                        │ │
│ │ .hero-copy                                         │ │ aside.week-note (paper, 1px ink) │ │
│ │  .kicker  mono 11px accent-dark                    │ │  이번 주 출처 지수 2026-52       │ │
│ │  H1 serif clamp(2.2rem,4.6vw,3.75rem)             │ │  질문 6,549 · 답변 39,155       │ │
│ │    “AI가 인용할 1차 근거를, 3분 만에 발행.”         │ │  인용 226,399                   │ │
│ │  .hero-motto 한 줄 부제                            │ │  가장 많이 인용된 출처 5곳       │ │
│ │  form.search  input + [빈틈 찾기 →] ← 첫 뷰포트     │ │  GenRank.com 출처 지수 전체 보기 ↗│ │
│ │  .chip-row  [치과][이커머스][알트코인][은행]         │ └────────────────────────────────┘ │
│ └────────────────────────────────────────────────────┘                                    │ │
│ section.revisit-bar ─ 전주(2026-12-13) 대비 근거 점수 54→62(▲8) … · 다음 측정 주 2026-12-28(월) 09:00 KST · D-5 │
│ (연결 시) section.live-results — API 검색 결과                                              │
│ section.sample-section#sample-questions — 질문 목록 (첫 행이 첫 뷰포트 900px 안에 들어옴)     │
│ section.about-section#about — 누구를 위한, 어떤 순간의 도구인가                                 │
│   .who-when(border-top:3px accent) · .lede · .opp-callout-hero(border-top:8px accent)       │
│ section.published-section — 발행 완료 · 다음 주 월요일 인용 반영 추적 (있을 때)               │
│ section.saved-section — 저장한 질문 · 내 기준점과 측정 주 변화 추적 (있을 때)                   │
│  H2 “지금 GenRank API가 답한 질문” / featured-status 줄 …                                  │
│  ol.question-index  border-top:1px ink                                                      │
│   └ li.q-row > div.q-card > div.q-row-grid (grid-template-columns: 40px 1fr 140px 22px; gap:16px) │
│       ① .q-no 01  ② .q-body (flex column):                                                   │
│            a.q-link.q-text-link > .q-text  serif 20px                                        │
│            .q-meta  mono 11px: “치과 · 2026-52주 · 인용 20건 · 출처 13곳 · 근거 점수 62 (C+)” + API 배지 │
│            .q-data-row → [GenRank 질문 원문 ↗][카테고리 순위 ↗]  수치 출처: GenRank.com       │
│            .q-finding  [한 줄 발견] 1차 출처 공백 2종(언론·참고자료) …                        │
│            .q-opp      [공략 가능 빈틈] 상위 인용 7곳 중 FAQPage JSON-LD 1곳 · 수치 표 2곳 …  │
│            .q-week     [주간 변화 프리뷰] 전주(2026-12-13) 대비 54→62 …                      │
│        ③ .q-mix (mixbar 140px)  ④ .q-go-link →                                            │
│      .q-links (flex wrap; padding-left:62px): URL 텍스트 ↗ · 카테고리 순위 ↗ · 발행 키트 바로 열기 → │
│            [저장하고 매주 추적] [발행 완료 · 다음 주 추적]                                     │
│ section.how — .how-grid 4열 (repeat(4,minmax(0,1fr))) — 01 발행 빈틈 / 02 발행 키트 / 03 근거 지도 / 04 출처 유형 구성 │
│ section.method-note — 데이터와 한계 · footer                                                      │
└──────────────────────────────────────────────────────────────────────────────────────────┘
```

```
┌──────────────────────────────────────────────────────────────────────────────────────────┐ 1280px — 보고서 /q/{slug}
│ topbar (sticky)  [■ Citation Lens]                                   [GenRank.com ↗] [● 연결] │
│ main.report  max-width:1180px                                                               │
│  nav.crumbs  질문 해부 / 2026-52주 / 치과                                                       │
│  article.report-head  display:flex; justify-content:space-between; align-items:flex-end      │
│    .head-main: .head-tags [체험 모드] [선택 질문] · H1.q-title serif clamp(1.85rem,4.2vw,3.3rem) │
│                .q-meta 측정 주 · AI 6곳 · GenRank.com 질문 페이지 ↗ · 카테고리 순위 ↗           │
│    .head-actions (flex wrap): [발행 키트 열기][질문 저장][링크 복사][요약 복사][브리프 복사][액션 브리프][새 측정 주 확인] │
│  aside.opp-callout ─ 공략 기회 수치: 상위 인용 8곳 중 7곳(87.5%)이 FAQPage JSON-LD 미보유 …      │
│  section.verdict  display:grid; grid-template-columns:270px minmax(0,1fr); background:ink      │
│    .verdict-score: 라벨 · .verdict-num serif 92px accent-light “62” · “C+ · 부분 확인 필요”       │
│    .verdict-copy: .verdict-line · .verdict-stats (flex, 5항목: 인용 20/고유 출처 13/1차 출처 2/공백 2/출처 없는 답변 0) │
│                   .verdict-datalinks → [GenRank 질문 원문 ↗][카테고리 순위 ↗]                    │
│                   .verdict-next “결과 → 다음 행동”                                                   │
│  section.track-panel#track ─ 재방문 추적: 발행 완료 체크 → 다음 주 월요일(2026-12-28) 추적 + .ics    │
│  section.week-preview ─ 전주 대비 프리뷰(.diff-list 6행: 점수·1차 출처·복수 답변 비율·공백·인용·출처) │
│  section#opportunity  (01) — .next-actions 4열 → 원문 구조 점검 패널(.audit-wrap overflow-x:auto, table min-width:720px) │
│       → #opp-list 빈틈 목록 → .gap-grid 2열(1fr 1fr) 진단 카드 → .rx-list 처방 카드 3장 → 복사 버튼 2개 │
│  section#kit          (02) — .kit-grid 1열, .kit-card ×3 (FAQPage JSON-LD / 팩트시트 / 체크리스트, pre.max-height:420px) │
│  sections #findings(03) · #map(04, details.model-row 5열) · #types(05, .types-grid 1.05fr .95fr) · #coverage(06, .matrix-wrap) │
│  sections #linkcheck(07) · #checklist(08) · #brief(09) · footer                                    │
└──────────────────────────────────────────────────────────────────────────────────────────┘
```

### ASCII 텍스트 와이어프레임 — 모바일 390×844 (1단 스택 · 가로 넘침 0)

```
┌──────────────────────────────────┐ 390 × 844 (devicePixelRatio 2, is_mobile)
│ topbar 56px [■ Citation Lens] [●]│  .brand-sub · .nav-ext display:none (@media max-width:760px)
├──────────────────────────────────┤
│ .hero  grid-template-columns:1fr │  (max-width:1020px에서 2열→1열)
│  .kicker 10px                    │
│  H1 serif 2.35rem→clamp          │
│  .hero-motto (1줄 부제)           │
│  form.search  flex-direction:column│ input 밑줄 2px ink + [빈틈 찾기 →] 좌측 정렬
│  .chip-row  [치과][이커머스][알트코인][은행] │
│  aside.week-note (아래로 스택)     │
│ section.revisit-bar (1열)         │  전주 대비 변화 · 다음 측정 주 2026-12-28(월) · D-5
│ ol.question-index                 │
│ section.about-section#about       │  who-when · lede · .opp-callout-hero (24곳 중 21곳 87.5%)
│  li.q-row > .q-row-grid          │  max-width:760px: grid-template-columns:26px minmax(0,1fr) 18px
│   [01] 제목 serif 17.5px →        │  .q-mix display:none (mixbar 숨김)
│        .q-meta mono 10px          │
│        .q-data-row [GenRank 질문 원문 ↗][카테고리 순위 ↗] │
│        .q-finding / .q-opp / .q-week │
│        .q-link · .q-go-link →      │
│   .q-links (padding 0 2px 12px)   │  [발행 키트 바로 열기 →] [저장하고 매주 추적] [발행 완료 · 다음 주 추적]
│        각 버튼 min-height 36–40px   │
│ .how-grid 1열 (@media max-width:760px) │
│ footer                            │
│                                  │
│ 보고서 (/q/{slug}) 390×844:       │
│  H1 clamp(1.6rem,7.6vw,2.2rem) · .head-actions width:100% │
│  .opp-callout 1열 · .verdict 1열(점수 위 → 숫자 64px → 통계 3열 그리드) │
│  .track-panel: .track-form input flex:1 1 100%, 버튼 40px │
│  .next-actions 1열(가로형, min-height 44px) · .gap-grid 1열 │
│  .audit-wrap / .matrix-wrap 안에서만 가로 스크롤 (페이지 scrollWidth == innerWidth: 넘침 0) │
│  .kit-card padding 12px · .kit-pre 10.5px max-height 320px · .btn 40px · .btn-sm 32px │
└──────────────────────────────────┘
```

실제 `style.css` 레이아웃 규칙 요약: `* { box-sizing:border-box }`, 모든 그리드 열 `minmax(0,1fr)`, 긴 URL `overflow-wrap:anywhere`. 브레이크포인트는 **`@media (max-width:1020px)`**(히어로 1열·요약 1열·진단 카드 1열·다음 행동 2열) → **`@media (max-width:760px)`**(상단바 56px·검색 세로 스택·질문 행 3열·`.q-mix` 숨김·`.audit-table{min-width:640px}`·`.track-form input{flex:1 1 100%}`) → **`@media (max-width:640px)`**(다음 행동 1열·처방 카드·발행 추적 버튼 40px·키트 카드 패딩 12px) → **`@media (max-width:420px)`**(h1 2.05rem·브랜드명 15.5px). `tests/verify.py`가 1440×900(와이드 데스크톱)과 390×844 모바일에서 `document.documentElement.scrollWidth - window.innerWidth <= 0`을 실제로 검사합니다.

### 콘셉트 — ‘에디토리얼 포렌식 인쇄물(Editorial Forensic Print)’

- **왜 이 디자인인가**: AI 답변의 인용 원문을 조사 보고서·판독 노트처럼 읽고, 공식 페이지에 붙일 **인쇄물 같은 발행 초안**을 뽑는 도구입니다. 그래서 신문·인쇄 보고서의 문법 — 따뜻한 종이 바탕, 검은 잉크, 주홍(朱紅) 강조, 세리프 제목, 모노스페이스 수치, 1px 괘선, 각진 2px 모서리 — 을 씁니다.
- **흔한 AI 생성 디자인을 쓰지 않는다**: 보라·인디고 **그라데이션 없음**, 네온 글로우·다크 대시보드 없음, 유리(glassmorphism)·블러 없음, 큰 라운드 카드·알약형 버튼 남발 없음, 웹폰트 다운로드 없음(시스템 폰트 스택만), 이모지 아이콘 없음(화살표 `→ ▲ ▼`·문자만), 그림자 없음(다이얼로그만 `9px 9px 0` 하드 오프셋), 차트 라이브러리 없음(전부 CSS 막대·색 블록·표). 키트 코드 미리 보기만 인쇄 반전(잉크 바탕 종이 글자) 모노스페이스 블록입니다.
- **정보 구조도 인쇄물처럼**: 모든 섹션이 `01…09` 번호 + 2px 상단 괘선(`.sec-head`)으로 시작하고, 표는 머리글 `<th scope>`·캡션을 갖습니다. 색은 장식이 아니라 **출처 유형 9종 데이터 인코딩**에만 씁니다.

### 컬러 토큰 (`:root`, 실제 값)과 WCAG 명도 대비

| 토큰 | 값 | 용도 | 대비(배경 대비) |
| --- | --- | --- | --- |
| `--paper` | `#F2EEE5` | 종이 바탕(`body`, 상단바, 페이지) | — (`theme-color` 동일) |
| `--paper-2` | `#E9E3D5` | 보조 바탕(표 머리, 코드, mixbar 바닥) | — |
| `--paper-3` | `#FAF7F1` | 카드 바탕(원문 점검 패널, 빈틈·처방 카드, 키트 카드, 다이얼로그) | — |
| `--ink` | `#191C1D` | 잉크 본문·제목·1px 괘선·반전 블록·키트 코드 미리 보기 | paper 대비 **14.80:1** |
| `--ink-2` | `#34393B` | 보조 본문 | paper 대비 **10.11:1** |
| `--muted` | `#6D6759` | 캡션·메타 | paper 대비 **4.86:1** (AA) |
| `--rule` / `--rule-soft` | `#CFC6B5` / `#DDD6C7` | 괘선·점선 구분 | — |
| `--accent` | `#C94A26` (주홍) | 강조 밑줄·배지·버튼 hover | paper 대비 4.04:1 (굵은 글씨·비텍스트) |
| `--accent-dark` | `#9C3517` | 강조 텍스트(작은 라벨·링크·빈틈 강조) | paper 대비 **6.18:1** (AA) |
| `--accent-light` | `#F08A62` | 반전 블록(ink 배경) 위 링크 | ink 대비 **6.95:1** |

출처 유형 9종 색(`--t-*`, 색각 이상 대비해 명도·채도 다름 + 항상 텍스트 라벨 동반): 공공 `#1F6B4F` · 언론 `#B03A2A` · 참고자료 `#6B5B2A` · 포털·블로그 `#2C6A8A` · 커뮤니티 `#B36B18` · 리뷰·중개 `#8A4A63` · 쇼핑 `#9A822A` · 소셜 `#4E7C3D` · 기타 `#8B8477`.

### 타이포그래피 (시스템 폰트만, 웹폰트 요청 0건)

- **제목(세리프)**: `"Noto Serif CJK KR", "Noto Serif KR", "Nanum Myeongjo", "Batang", Georgia, serif` — 히어로 `clamp(2.2rem, 4.6vw, 3.75rem)`/1.13, 보고서 질문 제목 `clamp(1.85rem, 4.2vw, 3.3rem)`/1.18, 섹션 제목 `clamp(1.5rem, 2.6vw, 2rem)`.
- **본문(산스)**: `"Pretendard", "Noto Sans CJK KR", "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", "Segoe UI", sans-serif` — 16px/1.6, `word-break: keep-all`, `overflow-wrap: break-word`.
- **수치·라벨(모노)**: `"Noto Sans Mono CJK KR", "Liberation Mono", "D2Coding", ui-monospace, "SFMono-Regular", Consolas, monospace` — 메타·라벨·표 숫자(`font-variant-numeric: tabular-nums`), 키트 코드 미리 보기 11.5px.
- 지면 폭 `--max: 1180px`, 좌우 여백 `--pad: clamp(18px, 3.2vw, 40px)`.

### 레이아웃과 브레이크포인트별 실제 전환 (`style.css` 미디어쿼리)

| 구간 | 주요 전환 |
| --- | --- |
| **> 1020px (데스크톱)** | 히어로 2열 `1.55fr / .72fr`, 요약 2열(`270px` 점수 + 설명), 진단 카드 2열(`1fr 1fr`), 출처 유형 2열(`1.05fr .95fr`), 근거 지도 행 5열, 다음 행동 4열, 읽는 법 4열, 키트 카드 1열(표 너비 전체, 코드 미리 보기 `max-height:420px`) |
| **≤ 1020px (태블릿)** | 히어로 1열, 요약 1열(점수 위·숫자 76px 우측), 진단 카드 1열, 다음 행동 2열, 출처 유형·근거 지도 상세 1열, 읽는 법 4→2열 |
| **≤ 760px (모바일·큰 폰)** | 상단바 56px, 검색창 세로 스택(입력 아래 2px 밑줄, 버튼 좌측), 질문 행 4→3열(mixbar 숨김, 제목 17.5px, 링크 줄 전체 폭), 다음 행동 2열, 읽는 법 1열, 요약 지표 3열, 근거 지도 행 3줄 그리드, 원문 점검 표 `min-width:640px`로 `.audit-wrap` 안에서만 가로 스크롤, 키트 코드 미리 보기 `max-height:320px` |
| **≤ 640px (휴대전화 — 390×844 검증)** | 다음 행동 카드 1열·가로형(최소 높이 44px), 진단 카드 패딩 14px·큰 숫자 36px, 처방 카드 제목 1.05rem, 원문 점검 패널·키트 카드 패딩 12px, 빈틈 목록 번호 26px 열, `.btn` 최소 높이 40px · `.btn-sm` 32px · `.chip` 32px · 저장 버튼 36px |
| **≤ 420px (작은 폰)** | 히어로 h1 2.05rem, 브랜드명 15.5px, 연결 버튼 라벨 120px 말줄임, 기준선 표 보조 숫자 숨김·막대 34px |

- **가로 넘침 방지**: `* { box-sizing: border-box }`, 모든 그리드 `minmax(0, 1fr)`, 긴 URL `overflow-wrap: anywhere`. 넓은 표(교차 매트릭스 `min-width:690px`, 원문 점검 표 `min-width:720px`, AI 쌍 표 없음)는 `.matrix-wrap`/`.audit-wrap`(`overflow-x:auto`, `-webkit-overflow-scrolling:touch`) **안에서만** 가로 스크롤됩니다. `tests/verify.py`가 390×844에서 `scrollWidth - innerWidth <= 0`(첫 화면·보고서·키트)과 `matrix-wrap.scrollWidth(690) > clientWidth(352)`를 실제로 검사합니다.
- **접근성**: 스킵 링크, `:focus-visible` 2px 주홍 윤곽선, `<details>/<summary>` 아코디언, 체크박스 `<label>` 연결, 표 머리글 `scope`, `aria-label`/`aria-live="polite"`, `role="img"` + `aria-label`(mixbar), `prefers-reduced-motion: reduce`, 체크리스트 상태 텍스트(색만으로 구분하지 않음), 코드 미리 보기 `<pre>` 키보드 스크롤.

---

## 1. 무엇을 하는 서비스인가

| 화면 | 내용 |
| --- | --- |
| **첫 화면 질문 행** | `한 줄 발견`(1차 출처 공백·유형 구성) + **`공략 가능 빈틈`**(사전 점검 스냅샷: 상위 인용 N곳 중 FAQPage JSON-LD n곳 · 수치 표 n곳 — 첫 빈틈) + **`주간 변화 프리뷰`**(전주 대비) + GenRank.com 질문 페이지 URL·링크·카테고리 순위 링크 + **`발행 키트 바로 열기 →`** + `저장하고 매주 추적`. API 연결 시 이 자리에 GenRank API 실응답 질문이 먼저 옵니다. |
| **01 발행 기회** | 빠른 이동 4버튼 → **원문 구조 점검 패널**(요약 수치 + 원문별 HTTP·JSON-LD·수치 표·canonical·meta 표 + `원문 구조 다시 점검`) → **공략 가능 빈틈 목록**(구조 점검 × GenRank 교차, `#opp-list`) → 진단 카드 2장(1차 출처 공백 / 이 질문의 인용 데이터) → 처방 카드 3장(근거 공백 보완 · 발행 키트 게시 · 오늘의 실행) → 액션 브리프 복사(Markdown/Slack) |
| **02 1차 근거 발행 키트** | 키트 01 FAQPage JSON-LD(스키마 코드 미리 보기·복사·`.json` 다운로드) / 키트 02 1차 근거 팩트시트 Markdown(핵심 기준표·빠진 공식 근거 항목 템플릿·원문 구조 점검 표·복사·`.md` 다운로드) / 키트 03 편집자·팀 전달용 체크리스트(복사·`.md` 다운로드) |
| **03 렌즈가 찾은 것** | 이 질문에서만 읽히는 5가지 사실 — 1차 출처 공백, 출처 유형 구성, 출처 재사용(2개 이상 답변에 등장), 출처 누락, 브랜드명 일치 / GenRank 자기 인용 / 근거 넓이 |
| **04 근거 지도** | 6개 AI별 답변에 나온 이름(순위 순)과 인용 지문(출처 유형 색 블록). 행을 펼치면 인용 목록(원문 링크·유형·제목)과 답변 원문(API 연결 시) |
| **05 출처 유형 구성** | 이 질문 인용이 9개 유형에서 차지하는 비중과 이번 주 전체 출처 지수(2026-52주) 기준선 표 |
| **06 출처별 인용 범위** | 출처 × AI 답변 매트릭스 — 어느 출처가 몇 개 AI 답변에 등장했는지(2개 이상 / 1개만). 2개 이상 답변에 같은 출처가 등장했다고 독립 검증은 아니라는 해석 안내 |
| **07 인용 원문 링크 검증** | 인용된 링크를 서버가 실제로 열어 현재 HTTP 상태와 페이지 제목 확인. GenRank 기록 제목과 다르면 ‘제목 다름’ 표시 |
| **08 인용 전 체크리스트** | 이 데이터에서 자동 생성된 확인 항목과 원문 링크. 체크 상태는 브라우저 localStorage에만 저장 |
| **09 공유용 브리프** | 발견·1차 출처 공백·체크리스트를 Markdown/Slack 형식으로 1클릭 복사 |
| **질문 저장 → 주간 변화** | 저장 시점 스냅샷(점수·1차 출처·복수 답변 인용 출처 비율·1차 출처 공백·인용·고유 출처)을 브라우저에 보관, 측정 주가 바뀌면 `내 저장 시점 대비`(▲▼) 표시. `현재 수치를 새 스냅샷으로 저장` |
| **새 측정 주 확인** | `GET /api/genrank/runs?language=ko&weeks=2`로 최신 완료 측정 주 확인 → 새 주면 실응답 강제 갱신(`x-citationlens-refresh: 1`), 같으면 “최신 측정 주입니다” 안내 |

### 왜 기존 ‘출처 감사·순위표’와 다른가

- **결과물이 분석 보고서가 아니라 ‘게시할 수 있는 자산’입니다** — 인용 원문의 구조(JSON-LD·수치 표·canonical)를 실제 HTTP로 점검해 빈틈을 찾고, FAQPage JSON-LD 코드·팩트시트 Markdown·편집자 체크리스트를 파일로 뽑아 공식 페이지에 바로 붙이게 합니다.
- **GenRank 인용 데이터 + 인용 원문 HTML 구조**라는 두 데이터를 엮습니다 — GenRank만으로는 알 수 없는 “그 인용 원문에 구조화 데이터·수치 표가 있는가”를 직접 연 페이지에서 추출해 교차 분석합니다.
- **첫 화면 3문항은 저장 없이도** 공략 가능 빈틈 수치와 발행 키트 링크가 보이고, API 연결 시 실응답으로 갱신됩니다.
- 첫 화면 질문 행에서 **GenRank.com 질문 페이지·카테고리 순위로 바로 이동**할 수 있고, SSR 첫 HTML에도 그 링크(URL 텍스트 포함)가 데이터 옆에 들어 있습니다.
- GenRank.com 점수·순위가 아닌 **Citation Lens 자체 지표**임을 화면 곳곳과 산식에 명시하고, GenRank.com의 공식 발표·보증이 아님을 푸터에 고지합니다.

---

## 2. GenRank.com API 연동

### 사용하는 라우트 (모두 `GET`, `Authorization: Bearer grk_…`, `language=ko`)

| 용도 | 호출 경로 | 화면에서 쓰는 곳 |
| --- | --- | --- |
| 키 확인·모델 패널 | `/models?language=ko` | API 연결 검증 (1회) |
| 카테고리 검색 | `/categories?language=ko&q={검색어}&limit=12` | 실시간 검색 1단계 |
| 카테고리의 질문 목록 | `/categories/{key}/questions?language=ko&limit=20` | 실시간 검색 2단계 (+카테고리 이름 보강) |
| 질문별 답변 원문·인용 | `/questions/{slug}/results?language=ko` | 보고서 분석 (질문 1개 = 일일 한도 1건 차감) |
| 전주 스냅샷 | `/questions/{slug}/results?language=ko&week={전주 일요일}` | 첫 화면 `주간 변화 프리뷰`·보고서 `.week-preview` (측정 주별 1회, 영구 캐시) |
| 측정 주 확인 | `/runs?language=ko&weeks=2` | `새 측정 주 확인` 버튼 — 완료(`completed`)·전국(`national`) 최신 `week_start` |
| 주간 출처 지수 기준선 | `/sources?language=ko&limit=10` | 05 출처 유형 구성의 ‘이번 주 전체 출처 지수’ 기준선 (세션 1회) |

- 응답 매핑: `question{slug,text,intent,categories,week_start,methodology_version}` → `https://www.genrank.com/ko-kr/q/{slug}`; `responses[].citations[{url,domain,title,type}]` → 유형 분류(API `type` 우선, `null`이면 도메인 규칙 추정 + 화면에 `추정` 표시); `entities[].slug` → `https://www.genrank.com/ko-kr/e/{slug}`; `week_start`·`methodology_version`은 최상위/meta에서 읽음.
- 캐시: 서버 5분 메모리 캐시(`X-CitationLens-Cache: HIT/MISS/STALE`, `/runs`·`x-citationlens-refresh: 1`은 우회), 브라우저 `cl_live_v1:{slug}`·`cl_featured_v1:{slug}`(12h)·`cl_prev_v1:{slug}`(영구)·`cl_audit_v1:{slug}`(원문 구조 점검).
- **SSR 첫 HTML의 GenRank 링크**: 질문 행마다 `data-genrank-url`, URL 텍스트 `www.genrank.com/ko-kr/q/{slug} ↗`, `카테고리 순위 ↗`가 첫 HTML에 그대로 들어갑니다(`index.html`의 `#initial-questions-json` + `<noscript>`에도 링크 포함).

### API 연결 구조

```
브라우저 (index.html / app.js / lens-core.js / demo-data.js)
   │  fetch('/api/genrank/...')   ← 같은 출처, 키 없음 (필요 시 x-citationlens-refresh: 1)
   │  fetch('/api/source-audit')  ← 인용 원문 HTTP/HTML 구조 점검 (JSON-LD·table·canonical·meta)
   │  fetch('/api/linkcheck')     ← 인용 링크 상태·제목
   ▼
server.js (Node 무의존성)
   ├─ /api/key        POST(검증 후 메모리 보관) · DELETE
   ├─ /api/status     connected · keySource(env/memory) · 한도 헤더 요약
   ├─ /api/genrank/*  경로 화이트리스트 + 쿼리 화이트리스트 → https://www.genrank.com/api/v2/*
   ├─ /api/source-audit  최대 8 URL · 동시 4 · URL당 5초 · 128KB · SSRF 차단 · 10분 캐시
   ├─ /api/linkcheck  인용 URL 상태·제목 (SSRF 차단)
   └─ 정적 파일 + /q/{slug} SSR HTML · sitemap.xml · robots.txt
```

---

## 3. 체험(데모) 모드 데이터

API 키 없이도 바로 체험할 수 있도록 **실제 공개 데이터 스냅샷** 3문항, **전주(2026-51주) 스냅샷**, **인용 원문 구조 점검 스냅샷(2026-12-22)** 을 내장했습니다.

| 질문 | 공개 페이지 (2026-52주, 2026-12-20 측정, v7.2) | 특징 (구조 점검 스냅샷) |
| --- | --- | --- |
| 합리적인 가격의 네트워크 치과 브랜드는? | [/ko-kr/q/dental-network-brands-affordable](https://www.genrank.com/ko-kr/q/dental-network-brands-affordable) | 인용 20건·출처 13곳, 기타 65%, 1차 출처 2건(공공), 공백 2종(언론·참고자료) · 상위 인용 8곳 중 열림 7곳, **FAQPage JSON-LD 1곳·수치 표 2곳·canonical 5곳·meta 5곳·질문형 제목 1곳** |
| 초보자가 온라인 스토어 열기 가장 좋은 이커머스 플랫폼은? | [/ko-kr/q/e-commerce-platforms-easiest-beginners-launching-first-store-ko](https://www.genrank.com/ko-kr/q/e-commerce-platforms-easiest-beginners-launching-first-store-ko) | 인용 27건·출처 19곳, 기타 85%, 1차 출처 0건, 공백 3종(공공·언론·참고자료) · 상위 8곳 열림, **FAQPage 1곳·수치 표 2곳·canonical 4곳·meta 5곳** |
| 가장 유망한 알트코인은? | [/ko-kr/q/promising-altcoins-ko](https://www.genrank.com/ko-kr/q/promising-altcoins-ko) | 인용 25건·출처 22곳, 언론 32%, 공백 1종(공공) · 상위 8곳 중 열림 6곳(시간 초과 1·거부 403 1), **FAQPage 1곳·수치 표 0곳·canonical 5곳·meta 5곳** |

- **구조 점검 스냅샷 출처**: `POST /api/source-audit`로 각 질문의 상위 인용 URL 8곳을 2026-12-22에 실제로 열어 추출한 결과를 `demo-data.js` `audits`에 그대로 저장했습니다(실패한 URL은 실패 사유와 함께 기록).
- **전주 스냅샷**: API v2 `?week=2026-12-13` 실응답(방법론 v7.1)을 분석 엔진으로 계산한 지표를 `prevSnapshots`에 내장(체험 모드 첫 화면·보고서 `전주 대비 프리뷰`).
- 공개 페이지에 접힌 인용은 표시된 만큼만 담고 `demo_hidden`에 생략 수를 적었습니다. 답변 원문(`response_text`)은 API 연결 시 표시됩니다.

---

## 4. Citation Lens 지표 산식 (GenRank.com 점수와 무관한 자체 지표)

### 4-1. ‘근거 점검 점수’ (0–100)

| 항목 | 배점 | 계산 |
| --- | --- | --- |
| 출처 인용 비율 | 15 | 출처를 인용한 답변 수 ÷ 응답한 AI 수 |
| 출처 다양성 | 20 | `min(1, 고유 출처 수 ÷ (응답 AI 수 × 2.2))` |
| 1차 출처 비중 | 25 | `min(1, (공공+언론+참고자료) 인용 ÷ 전체 인용 ÷ 0.30)` |
| 복수 답변 인용 출처 비율 | 20 | 2개 이상 AI 답변에 등장한 출처 수 ÷ 고유 출처 수 |
| 최다 출처 비중 완화 | 15 | `1 − (가장 많이 인용된 출처의 인용 ÷ 전체 인용)` |

등급: A(≥82) · B+(≥74) · B(≥66) · C+(≥57) · C(≥46) · D+(≥36) · D(＜36). 라벨: 탄탄함 / 부분 확인 필요 / 근거 엷음 / 근거 취약.

### 4-2. 1차 출처 공백

- **1차 출처** = `공공(public)` · `언론(media)` · `참고자료(reference)`. 나머지 6종은 2차 자료.
- **공백 유형 수** = 1차 출처 3종 중 인용 0건인 유형 수(0–3). 유형별 인용 수, 이번 주 전체 출처 지수의 같은 유형 비중, 1차 출처 비중을 함께 봅니다.
- **공식 안내(officialHint) 인용 수**: 도메인 규칙으로 공식 도움말·고객센터·FAQ·요금·가이드 성격(`help.`·`support.`·`docs.` 등 서브도메인, `/help`·`/faq`·`/pricing` 경로, 제목 패턴)을 추정한 인용 수.
- **빈틈(Opportunity)**: GenRank 데이터 빈틈(1차 출처 공백·공식 안내 0건·기타 유형 50% 이상·출처 재사용)과 원문 구조 점검 빈틈(FAQPage JSON-LD·`<table>`·canonical·meta description·질문형 제목)을 합쳐 최대 6개 번호 목록으로 표시합니다.

> 해석 주의: 질문 하나의 표본은 AI당 답변 24개 내외로 작습니다(GenRank도 질문 단위 수치는 방향성으로 읽으라고 안내). 공백·빈틈은 참고 지표입니다.

---

## 5. 안정성·보안

### 5-1. 상태별 오류 UI (화면 제목 · 안내문 · 다시 시도 버튼)

`app.js`의 `ERROR_STATES` 표 + `errorStateInfo(err)` + `errorPanelHtml(err, opts)`가 모든 화면(첫 화면 실응답·검색·질문 목록·보고서·링크 검증)의 오류를 같은 모양으로 그립니다. 각 오류 박스에는 `data-error-code="…"`가 붙고 **다시 시도 버튼**이 붙습니다.

| 상태 코드 | 상황 | 화면 제목 | 재시도 |
| --- | --- | --- | --- |
| `TIMEOUT` | `AbortController` 15초 초과, 서버 업스트림 18초 초과(→ HTTP 504 `TIMEOUT`) | 응답 시간 초과 | 다시 시도 / 다시 검색 |
| `EMPTY` | 200이지만 본문 비었거나 JSON 아님, `question` 없음, `/runs` 완료 주 없음 | 빈 결과 | 다시 시도 |
| `RATE_LIMITED` (429) | 분당 한도 초과, `Retry-After` 초 안내 | 요청 한도 초과 (429) | 다시 시도 / 다시 검색 |
| `QUOTA_EXCEEDED` (429) | 하루·월 한도 소진 | 한도 소진 (429) | 다시 시도 |
| `NETWORK` | `fetch` 실패(오프라인 등) | 요청 실패 — 네트워크 오류 | 다시 시도 |
| `UPSTREAM_ERROR` (502) | 프록시가 GenRank.com에 연결 실패 | 요청 실패 — GenRank.com 연결 오류 (502) | 다시 시도 |
| `UNAVAILABLE` (503) | 인덱스 일시 응답 불가 | 요청 실패 — 인덱스 응답 없음 (503) | 다시 시도 |
| `NO_KEY` / `UNAUTHORIZED` (401) | 키 미연결 / 키 거부 | API 키 없음 / API 키 거부 (401) | API 키 연결 / 다시 시도 |
| `NOT_FOUND` (404) | 없는 질문 | 질문을 찾지 못함 (404) | 다시 시도 |
| `AUDIT_FAILED` (원문 점검 패널) | `/api/source-audit` 실패 | 원문 구조 점검 실패 | 원문 구조 다시 점검 (GenRank 빈틈은 그대로 표시) |
| 검색 0건 `.lr-empty` | 카테고리 0건 | — | 같은 단어로 다시 검색 / 검색어 지우기 |
| 절전 지연 `.loading-slow` | 로딩 10초 초과 (`app.js slowHint()` setTimeout 10000ms) | — | “Render 무료 서버가 절전에서 깨는 중일 수 있습니다” 안내 · `/states`에서 미리보기 |

### 5-2. 그 밖의 안정성·보안

- **키 비공개**: 서버 메모리(또는 환경변수)에만 보관. `/api/status`·화면·localStorage·캐시·로그에 키를 기록하지 않습니다. `DELETE /api/key` 즉시 메모리에서 삭제.
- **프록시 화이트리스트**: `/api/genrank/*`는 문서에 있는 GET 경로(`categories*`, `questions/*/results`, `sources`, `models`, `runs`, `methodology`, `regions`, `entities/*`)와 쿼리(`language`, `q`, `limit`, `week`, `weeks`, `slugs` 등)만 허용. 업스트림 오류 시 만료 캐시가 있으면 `X-CitationLens-Cache: STALE` 폴백.
- **SSRF 방지 (`/api/source-audit`·`/api/linkcheck` 공용)**: http/https만, `localhost`·`.local`·`.internal`, 사설/링크로컬 IP(리터럴·DNS 해석 결과 모두), 리다이렉트 대상까지 차단. source-audit는 최대 8 URL·동시 4·URL당 5초·128KB까지만 읽고, 링크 검증은 최대 12 URL·64KB. `tests/verify.py`가 `127.0.0.1`·`localhost` 차단을 검사합니다.
- **점검 한계**: 외부 사이트가 자동 요청을 거부(403/429)하면 ‘열지 못했습니다’로 표시합니다(예: GenRank.com 자체 429, coincentral 403). 이 경우에도 GenRank 인용 데이터 빈틈은 그대로 표시합니다.
- **검색 노출**: `/`와 체험 질문 `/q/{slug}`는 서버에서 SSR HTML(본문·제목·설명·og:image·canonical·JSON-LD·발행 키트)을 넣어 응답합니다. `robots.txt`·`sitemap.xml` 제공, noindex 없음.
- **접근성**: 시맨틱 `<details>` 아코디언, 체크박스 라벨, 표 머리글, 스킵 링크, `focus-visible`, `prefers-reduced-motion`.

---

## 6. 폴더 구조

```
monetization/genrank-citation-lens/
├── index.html          # 앱 셸 + 다이얼로그 + 메타/JSON-LD + 초기 질문 데이터(링크 포함)
├── style.css           # 에디토리얼 포렌식 디자인 시스템 + v1.3 원문 점검·발행 키트 스타일
├── lens-core.js        # UMD: 출처 분류·지표·1차 출처 공백·빈틈·발행 키트 생성·HTML 렌더·parsePageStructure
├── demo-data.js        # UMD: 2026-52주 스냅샷 3문항 + 출처 지수 기준선 + 전주 스냅샷 + 원문 구조 점검 스냅샷
├── app.js              # 라우터·상태·실시간 API 검색/분석·전주 프리뷰·새 측정 주·원문 구조 점검·키트 복사/다운로드·오류 UI
├── server.js           # Node 무의존성 서버: GenRank 프록시·/api/source-audit·/api/linkcheck·SSR·sitemap/robots
├── package.json        # start/check 스크립트 (dependencies 없음)
├── favicon.svg · og.png
├── docs/
│   ├── screenshots/    # 데스크톱·모바일·실시간 흐름·발행 키트·원문 점검 스크린샷
│   ├── SUBMISSION.md   # 제출 기록·심사평·점수 변화
│   └── verify-result.json
├── tests/
│   └── verify.py       # Playwright 로컬 E2E 검수 (170개 체크 + 모의 GenRank 업스트림)
└── README.md
```

### 테스트 실행

```bash
node --check server.js && node --check app.js && node --check lens-core.js && node --check demo-data.js
python3 tests/verify.py     # Playwright Chromium 필요, docs/screenshots/ 갱신
```

`tests/verify.py`는 **170개 검사**로 다음을 확인합니다: `/api/status`·키 없음 401·프록시 라우트 거부·`/api/linkcheck`·`/api/source-audit` 사설 주소 차단·**`/og/{slug}.svg` 동적 SVG 카드(200·`image/svg+xml`)** → 첫 화면(**공략 기회 수치 콜아웃 24곳 중 21곳(87.5%)**·질문 카드 수치 옆 `data-genrank-link` 6개·**발행 완료 · 다음 주 추적 버튼**) → 보고서(**상단 공략 기회 수치 8곳 중 7곳(87.5%)**·verdict/원문 점검/발행 키트/도메인 섹션 수치 옆 GenRank 링크·**발행 완료 체크 저장(발행일·week_start·타겟 도메인 정규화)·`.ics` 다운로드(`DTSTART:20261228T000000Z`·`RRULE`·`VALARM`)·새 측정 주 비교(내 도메인 신규 인용·빈틈 해소)**) → 첫 화면(1차 근거 발행 스튜디오 히어로·누가/어느 순간·한 줄 발견·**공략 가능 빈틈 배지·발행 키트 바로 열기 링크**·주간 프리뷰·GenRank 링크) → 보고서(**01 발행 기회: 사전 점검 스냅샷 audit-status=ok·원문 표 8행·구조 점검 빈틈과 GenRank 빈틈 목록**·처방 카드 3장·주간 프리뷰·액션 브리프 복사 2종) → **02 발행 키트: 카드 3장·FAQPage JSON-LD 코드(`@type: FAQPage`·Question≥4)·팩트시트 Markdown(핵심 기준표·빠진 공식 근거 항목·원문 구조 점검 표)·편집자 체크리스트(체크박스 10+), 복사(클립보드), `.json`·`.md` 다운로드(파일명·내용 검증)** → 발견 5·근거 지도·출처 유형 구성·출처별 인용 범위·체크리스트 저장·북마크 스냅샷·주간 diff·저장 시점 갱신·첫 화면 행 저장 → 모바일 390×844(가로 넘침 0·매트릭스 내부 스크롤·발행 기회·발행 키트) → `file://` 체험 모드(발행 키트 포함) → 모의 GenRank 실시간 흐름(키 연결·실응답 첫 화면·`?week=` 전주 프리뷰·`새 측정 주 확인` 같은 주/새 주 강제 갱신·카테고리 검색·질문 목록·실시간 보고서·429·빈 결과·502·503·타임아웃 상태 UI·재시도·연결 해제) → SSR 첫 HTML(제목·본문·og·GenRank 링크·**01 발행 기회·원문 점검 스냅샷·발행 키트 FAQPage JSON-LD**)·sitemap·`index.html` 초기 데이터·**코드 전체에 v1.2 이전 프레이밍 표현이 남아 있지 않음**.

---

## 7. 배포 안내

| 항목 | 내용 |
| --- | --- |
| 공개 배포 | <https://citation-lens.onrender.com> — Render Web Service `citation-lens` (Singapore, 무료 플랜, 서비스 ID `srv-dckv1oe1egvs73buneng`) |
| 소스 저장소 | <https://github.com/wonjin990101-afk/won.jin/tree/main/citation-lens> (공개) · 제출용 `citation-lens` 브랜치 단일 커밋 |
| Render 설정 | Root Directory `citation-lens` · Build `node --check server.js` · Start `node server.js` · 환경변수 `GENRANK_API_KEY`(대시보드에만 저장) |
| 정적 체험판 | <https://wonjin990101-afk.github.io/won.jin/citation-lens/> — GitHub Pages, 체험 모드(해시 라우팅, 사전 점검 스냅샷·발행 키트 동작) |
| 시연 영상 | <https://youtu.be/T6kw-kn46Tw> (1:56) |
| 무료 인스턴스 절전 | 15분 비활성 시 잠들고 첫 요청 ~50초 → `scheduled-actions/🌐-citation-lens-깨어-있기`(5분 간격 `/api/status`) |
| 재배포 절차 | 코드 수정 → `python3 tests/verify.py` → `wonjin-repo/citation-lens/` 복사·main 푸시 → Render API `POST /v1/services/{id}/deploys`(vault `RENDER_API_KEY`) → 라이브 검증 → `monetization/citation-lens-branch` amend·force push → 새 커밋 URL로 공모전 재제출 |

---

## 8. 공모전 제출 현황

- 참가 번호 `0378` · 개발 트랙 · 마감 2027-01-11 (예선 통과 발표 2027-01-05, 최종 발표 2027-01-19).
- 제출 항목: 작품 이름 / GitHub 커밋 주소 / 배포 주소 / 시연 영상 주소 / 설명(2,000자 이내) / 쓴 AI 도구와 남의 자료.
- 제출 기록·지난 심사평·점수 변화는 `docs/SUBMISSION.md`에 있습니다.

---

## 9. 제작·데이터 고지

- **데이터 출처**: GenRank.com ([genrank.com/ko-kr](https://www.genrank.com/ko-kr)) — 공개 질문 페이지 3곳(2026-52주, 2026-12-20 측정, 방법론 v7.2), 공개 출처 지수 2026-52주, API v2 응답(`week=2026-12-13` 전주 스냅샷, 방법론 v7.1), 그리고 각 질문의 상위 인용 원문 24곳을 2026-12-22 `POST /api/source-audit`로 실제로 열어 추출한 HTML 구조(JSON-LD·`<table>`·canonical·meta). 라이선스 안내에 따라 출처를 표기했으며, GenRank.com의 점수·순위를 재가공한 것이 아니라 인용 목록을 분류·분석·점검한 것입니다.
- **GenRank.com 비보증 고지**: 이 서비스는 GenRank.com의 공식 발표나 보증이 아니며, 어떤 브랜드·순위도 평가·보증하지 않습니다. AI 추천 순위를 품질·판매 순위처럼 표현하지 않습니다.
- **제작 도구**: 코드·문구·디자인은 AI 코딩 도구(Claude)와 함께 작성했습니다. 기능 설계, 데이터 교차 규칙, 발행 키트 구성, 화면 구성은 이 서비스 목적에 맞게 직접 설계했습니다. 외부 이미지·폰트 파일 없이 시스템 폰트와 자체 SVG/Pillow 생성 `og.png`만 사용합니다.
- **한계**: 질문 단위 표본이 작아 방향성 지표입니다. 인용 유형은 API가 null일 때 추정이며 화면에 ‘추정’으로 표시됩니다. 원문 구조 점검은 외부 사이트의 응답에 따라 실패(403/429/시간 초과)할 수 있으며 실패 건은 표에 사유가 표시됩니다. 발행 키트의 `[ ]` 빈칸은 운영자가 공식 값으로 채워 게시하는 초안이며, 게시물의 정확성·법적 책임은 게시자에게 있습니다. 링크 검증·원문 점검은 서버 네트워크 환경에 따라 사이트가 요청을 거부할 수 있습니다.
