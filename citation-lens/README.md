# Citation Lens — AI 출처 팩트체크 & 편향 탐지기

> **GenRank.com 개발 트랙 공모전(2027, 1/11 마감) 출품용 MVP**
> 질문 하나로 6개 AI 서비스 답변의 **인용 출처를 유형별로 해부**하고, **교차 인용·출처 편중·원문 링크 상태**를 확인하는 웹 앱입니다.
> 데이터 출처: [GenRank.com](https://www.genrank.com/ko-kr) 공개 API v2 · 공개 에디션 2026-52주
>
> **공개 배포** <https://citation-lens.onrender.com> · **정적 체험판(GitHub Pages)** <https://wonjin990101-afk.github.io/won.jin/citation-lens/> · **시연 영상(1:56)** <https://youtu.be/T6kw-kn46Tw>

한 줄 소개: **“AI는 답을 내기 전에, 무엇을 읽었을까.”**

## 화면

### 첫 화면 — 누가, 어느 순간에 여는가 + 질문마다 ‘한 줄 발견’과 GenRank.com 직접 링크

> **누가, 어느 순간에 여나** — AI 검색 답에 브랜드·제품·정책이 오를 때, 마케터·PR·에디터가 그 답의 근거가 독립적인지·1차 출처인지 10초 안에 확인해 슬랙·보고서에 붙여 넣는 순간.

![Citation Lens 첫 화면 (체험 모드)](docs/screenshots/desktop-01-landing-viewport.png)

![Citation Lens 첫 화면 전체 — 질문별 한 줄 발견과 GenRank.com 질문·카테고리 순위 링크](docs/screenshots/desktop-02-landing-full.png)

### API 연결 시 첫 화면 — GenRank API 실응답을 먼저 불러옴

배포본처럼 `GENRANK_API_KEY`가 연결된 서버에서는 첫 화면의 질문 3개를 **GenRank API v2 실응답**(`/questions/{slug}/results`)으로 불러와 분석합니다(12시간 브라우저 캐시, 새로고침 버튼). 실패하면 체험 스냅샷으로 폴백하고 이유와 재시도 버튼을 보여 줍니다.

실제 배포본(https://citation-lens.onrender.com, 2026-12-22 `GenRank API 연결됨` 상태)에서 찍은 화면입니다.

| 실응답 첫 화면 | 실응답 질문 행 — 한 줄 발견 + GenRank.com 링크 |
| --- | --- |
| ![실응답 첫 화면](docs/screenshots/live-2026-12-22-landing.png) | ![실응답 질문 행](docs/screenshots/live-2026-12-22-featured.png) |

![실응답 보고서 상단 — 측정 주 2026-12-20 · 방법론 7.2](docs/screenshots/live-2026-12-22-report.png)

> `desktop-15-live-landing.png`·`desktop-16-rate-limit.png`는 `tests/verify.py`가 모의 GenRank 업스트림으로 검증할 때 캡처한 실시간 흐름 화면입니다.

### 보고서 — 근거 점검 요약 · 렌즈가 찾은 것 · 주간 변화(diff)

| 보고서 상단 (요약 + 한 줄 발견) | 렌즈가 찾은 것 |
| --- | --- |
| ![보고서 상단](docs/screenshots/desktop-04-report-top.png) | ![렌즈가 찾은 것](docs/screenshots/desktop-06-findings.png) |

| 관심 질문 저장 → 측정 주가 바뀌면 이전 스냅샷과 비교(주간 변화) | 모바일 보고서 상단 |
| --- | --- |
| ![주간 변화 diff](docs/screenshots/desktop-14-weekly-diff.png) | ![모바일 보고서](docs/screenshots/mobile-02-report-top.png) |

| 근거 지도 (행 펼침) | 출처 성향 | 교차 인용 |
| --- | --- | --- |
| ![근거 지도](docs/screenshots/desktop-05-map-open.png) | ![출처 성향](docs/screenshots/desktop-07-bias.png) | ![교차 인용](docs/screenshots/desktop-08-cross.png) |

| 인용 전 체크리스트 | 링크 검증 | 모바일 첫 화면 |
| --- | --- | --- |
| ![체크리스트](docs/screenshots/desktop-09-checklist.png) | ![링크 검증](docs/screenshots/desktop-10-linkcheck.png) | ![모바일 첫 화면](docs/screenshots/mobile-01-landing.png) |

> 스크린샷은 `tests/verify.py`(Playwright E2E, 86개 검사)가 실제 화면을 캡처해 `docs/screenshots/`에 갱신합니다. `desktop-15`·`desktop-16`은 모의 GenRank 업스트림으로 검증한 실시간 흐름 화면입니다.

---

## 1. 무엇을 하는 서비스인가

AI에게 “합리적인 가격의 네트워크 치과 브랜드는?”을 물으면 6개 AI 서비스가 각자 답을 내놓습니다. Citation Lens는 그 답을 **다시 순위로 그리지 않고**, 답이 기댄 **근거(citation)**를 해부합니다.

| 화면 | 내용 |
| --- | --- |
| **첫 화면 질문 행** | 질문마다 **한 줄 핵심 발견**(예: “인용 65%가 업체·개인 사이트 편중 · 1차 출처 2건 · 교차 인용 31%”)과 **GenRank.com 질문 페이지 · 카테고리 순위 직접 링크**를 함께 보여 줍니다. API 연결 시 이 자리에 GenRank API 실응답 질문이 먼저 옵니다. |
| **렌즈가 찾은 것** | 이 질문에서만 읽히는 5가지 발견 — 출처 편중, 2개 이상 AI가 함께 본 출처의 비율, 1차 출처 유무, 출처 없는 답변, 브랜드명이 제목에 든 인용, GenRank.com 자기 인용 등 |
| **02 근거 지도** | 6개 AI별로 답변에 나온 이름(순위 순)과 인용 지문(출처 유형 색 블록). 행을 펼치면 인용 목록(원문 링크·유형·제목)과 **답변 원문**(API 연결 시) |
| **03 출처 성향** | 이 질문의 인용이 9개 유형(공공·언론·참고자료·포털·블로그·커뮤니티·리뷰·중개·쇼핑·소셜·기타)에 어떻게 쏠렸는지, 같은 주 전체 출처 지수와 비교 |
| **04 교차 인용** | 출처 × AI 매트릭스. “같은 출처를 여러 AI가 봤다 = 독립 검증”이 아니라 **근거가 한 곳에 기댔다는 신호**일 수 있음을 보여 주고, AI 쌍별 자카드 유사도 제공 |
| **05 링크 검증** | 인용된 링크를 서버가 실제로 열어 현재 HTTP 상태와 페이지 제목을 확인. GenRank에 기록된 제목과 다르면 ‘제목 다름’ 표시 |
| **06 인용 전 체크리스트** | 이 데이터에서 자동 생성된 확인 항목과 원문 링크. 체크 상태·저장한 질문은 브라우저 localStorage에만 저장 |
| **07 공유용 근거 검증 브리프** | 발견·1차 출처·체크리스트를 **Markdown / Slack 형식으로 1클릭 복사**(미리 보기 포함). 슬랙·노션·보고서에 그대로 붙여 넣습니다 |
| **질문 저장 → 주간 변화(diff)** | 질문을 저장하면 그 시점의 스냅샷(점수·1차 출처·교차 인용률·인용·고유 출처)을 브라우저에 함께 보관하고, **측정 주(`week_start`)가 바뀌면** 첫 화면과 보고서가 이전 스냅샷과 비교한 변화(▲▼)를 보여 줍니다. ‘현재 수치를 새 스냅샷으로 저장’으로 기준을 갱신합니다. |

### 왜 기존 ‘대시보드·순위표·AI 비교’와 다른가

- 순위를 다시 그리거나 차트로 보여 주지 않습니다. **질문 단위 포렌식** — “이 답이 무엇을 인용했고, 그 근거가 독립적인가”를 봅니다.
- **한 줄 발견이 먼저** — 첫 화면 질문 행마다 “인용 65%가 업체·개인 사이트 편중 · 1차 출처 2건”처럼 결론을 먼저 보여 줍니다(“첫 화면이 설명 위주”라는 지적 반영).
- “출처 유형 구성 vs 이번 주 전체 출처 지수” 비교는 **이 질문에서만 읽히는 편중**을 드러냅니다. 예: 이커머스 질문은 인용 27건 중 23건(85%)이 업체·개인 블로그/안내 페이지, 1차 출처 0건.
- **교차 인용 = 근거 독립성 점검**이라는 관점, **원문 링크 실시간 검증**(GenRank 데이터 + 외부 웹 데이터 결합), **인용 전 체크리스트**까지 이어집니다.
- **재방문 장치** — 저장한 질문의 **측정 주 변경 감지(diff)**와 **실무용 근거 검증 브리프(Markdown/Slack) 1클릭 복사**. 보고서를 한 번 보고 끝나는 ‘출처 감사’가 아니라, 매주 다시 열어 변화를 추적하는 도구입니다.
- 첫 화면 질문 행에서 **GenRank.com 질문 페이지·카테고리 순위로 바로 이동**할 수 있고, API 연결 시 첫 화면 질문은 **GenRank API 실응답**으로 불러옵니다.
- GenRank.com 점수·순위가 아닌 **Citation Lens 자체 지표**임을 화면 곳곳과 산식에 명시하고, GenRank.com의 공식 발표·보증이 아님을 푸터에 고지합니다.

---

## 2. 실행 방법

### 요구 사항
- Node.js 18 이상 (외부 패키지 **0개**, `npm install` 불필요)
- 인터넷 (API 연결·링크 검증 시. 체험 모드는 오프라인에서도 동작)

### 로컬 실행

```bash
cd monetization/genrank-citation-lens
node server.js
# → http://localhost:8787
```

포트 변경: `PORT=9000 node server.js`

### GenRank API 키 연결 (둘 중 하나)

1. **화면에서 연결**: 상단 `체험 모드 · API 연결` → `grk_…` 키 입력 → `연결하고 확인`.
   키는 이 서버 프로세스의 **메모리**에만 저장되며, 페이지·localStorage·저장소에 남지 않습니다. 서버를 껐다 켜면 다시 넣으면 됩니다.
2. **환경변수(권장, 배포용)**:
   ```bash
   GENRANK_API_KEY=grk_... node server.js
   ```
   환경변수 키는 화면에서 연결 해제할 수 없고 서버 재시작까지 유지됩니다.

> **API 키 발급**: [https://www.genrank.com/api-key](https://www.genrank.com/api-key) — Google 로그인(한국어 페이지는 문자 인증) 후 무료 즉시 발급, **한 번만 표시**됩니다.
> **중요**: GenRank API는 CORS 헤더를 제공하지 않고 문서가 “키를 브라우저에 두지 말고 서버에서 호출하라”고 명시합니다. 그래서 이 앱은 정적 페이지가 아니라 **같은 서버의 `/api/genrank/*` 프록시**를 통해 호출합니다. 키가 HTML/JS 번들/리포지토리에 절대 들어가지 않습니다.

### 파일만 열어 체험 (서버 없이)

`index.html`을 브라우저로 열어도 **체험 모드(2026-52주 스냅샷 3문항)** 는 그대로 동작합니다(해시 라우팅 `#/q/{slug}`).
단, API 연결·링크 검증은 로컬 서버(`node server.js`)나 배포 서버에서만 동작합니다.

---

## 3. GenRank.com API 연동

### 사용하는 라우트 (모두 `GET`, `Authorization: Bearer grk_…`, `language=ko`)

| 용도 | 호출 경로 | 화면에서 쓰는 곳 |
| --- | --- | --- |
| 키 확인·모델 패널 | `/models?language=ko` | API 연결 검증 (1회) |
| 카테고리 검색 | `/categories?language=ko&q={검색어}&limit=12` | 실시간 검색 1단계 |
| 카테고리의 질문 목록 | `/categories/{key}/questions?language=ko&limit=20` | 실시간 검색 2단계 |
| 질문별 답변 원문·인용 | `/questions/{slug}/results?language=ko` | 보고서 분석 (질문 1개 = 일일 한도 1건 차감) |
| 주간 출처 지수 기준선 | `/sources?language=ko&limit=10` | ‘이번 주 전체 지수와 비교’ 기준선 (세션 1회) |

### 응답 → 분석 매핑 (`lens-core.js`)

- `question`: `slug`, `text`, `intent`, `categories`, `week_start`, `methodology_version`
  → `https://www.genrank.com/ko-kr/q/{slug}` 링크 및 측정 주 표시
- `models[]`: `model_id`, `name`, `provider`, `weight` → 가중치 표시(정렬·비교용, 점수 재계산 아님)
- `responses[]`: `status`, `response_text`, `entities[{name, slug, rank}]`, `citations[{url, domain, title, type}]`
  - `entities[].slug` → `https://www.genrank.com/ko-kr/e/{slug}` 링크
  - `citations[].type`이 있으면 그대로 사용(9종: `portal`, `social`, `community`, `directory`, `shopping`, `media`, `reference`, `public`, `other`), `null`이면 도메인 규칙으로 추정하고 화면에 **`추정`** 표시
- `/sources`: `surfaces[].types[].by_model[].responses`를 표면별로 합산해 유형 비중 기준선으로 사용(집계 단위가 ‘인용 답변’이라 질문의 ‘인용 건수’와 다름을 화면에 명시)

### 캐시·갱신

- **서버**: 성공한 GET 응답을 5분간 메모리 캐시(같은 요청 반복 시 `X-CitationLens-Cache: HIT`). 업스트림 장애 시 만료된 캐시가 있으면 `STALE`로 응답.
- **브라우저**: 실시간 질문 결과를 `localStorage`에 `cl_live_v1:{slug}` (측정 주·원응답)로 저장 → 재방문 시 즉시 렌더 후, 방금 불러온 응답(5분 이내)이 아니면 백그라운드로 최신 응답을 다시 받아 갱신(새 주 측정 반영). 첫 화면 실응답 질문은 `cl_featured_v1:{slug}`에 12시간 캐시하고 ‘새로고침’ 버튼으로 강제 갱신합니다.
- **한도 보호**: `/questions/results`는 질문 1개당 사용자 하루/월 한도 1건을 씁니다. 질문 1개를 열 때 카테고리 검색(1) + 질문 목록(1) + 결과(1질문) + `/sources`(세션 1회) 정도만 호출합니다. 첫 화면 실응답 질문은 하루 최대 3건(12시간 캐시)이고, 방금 받은 응답은 보고서에서 다시 호출하지 않습니다. 429 응답의 `Retry-After`를 화면에 안내하고 재시도 버튼을 제공합니다.

### API 연결 구조

```
브라우저 (index.html / app.js / lens-core.js / demo-data.js)
   │  fetch('/api/genrank/...')   ← 같은 출처, 키 없음
   ▼
server.js (Node 무의존성)
   ├─ /api/key        POST(검증 후 메모리 보관) · DELETE
   ├─ /api/status     연결 상태·한도 헤더 요약
   ├─ /api/genrank/*  경로 화이트리스트 + 쿼리 화이트리스트 → https://www.genrank.com/api/v2/*
   ├─ /api/linkcheck  인용 URL 상태·제목 확인 (SSRF 방지)
   └─ 정적 파일 + /q/{slug} SSR(서버사전렌더) HTML · sitemap.xml · robots.txt
```

---

## 4. 체험(데모) 모드 데이터

API 키 없이도 심사위원·사용자가 바로 체험할 수 있도록 **실제 공개 데이터 스냅샷** 3문항을 내장했습니다. 지어낸 데이터가 아닙니다.

| 질문 | 공개 페이지 (2026-52주, 2026-12-20 측정, v7.2) | 특징 |
| --- | --- | --- |
| 합리적인 가격의 네트워크 치과 브랜드는? | [/ko-kr/q/dental-network-brands-affordable](https://www.genrank.com/ko-kr/q/dental-network-brands-affordable) | 인용 20건·출처 13곳, 기타 65%, 1차 출처 2건, GenRank 자기 인용 3회 |
| 초보자가 온라인 스토어 열기 가장 좋은 이커머스 플랫폼은? | [/ko-kr/q/e-commerce-platforms-easiest-beginners-launching-first-store-ko](https://www.genrank.com/ko-kr/q/e-commerce-platforms-easiest-beginners-launching-first-store-ko) | 인용 27건·출처 19곳, 기타 85%, 1차 출처 0건 |
| 가장 유망한 알트코인은? | [/ko-kr/q/promising-altcoins-ko](https://www.genrank.com/ko-kr/q/promising-altcoins-ko) | 인용 25건·출처 22곳, 언론 32%, 구글 AI 개요 출처 누락 |

- **출처**: 각 공개 질문 페이지의 ‘AI별 답변’(이름·가중치·인용 도메인)과 ‘이 질문의 답변이 인용한 출처’ 표, 그리고 공개 출처 지수 페이지([/ko-kr/sources](https://www.genrank.com/ko-kr/sources))의 2026-52주 수치입니다.
- 공개 페이지에 “외 N곳”으로 접혀 있는 인용은 표시된 만큼만 담고 `demo_hidden`에 생략 수를 적었습니다(보고서 상단에 안내). 질문 응답의 원문 텍스트(`response_text`)는 공개 페이지가 제공하지 않아 데모에서는 비어 있고, API 연결 시 그 자리에 답변 원문이 표시됩니다.
- 데모 데이터는 `demo-data.js`에만 있으며, API를 연결하면 같은 질문도 **실시간 API 응답**으로 분석합니다(체험 모드와 실시간 응답이 섞이지 않도록 상단 태그로 구분: `체험 모드 · 2026-52주 공개 에디션 스냅샷` / `GenRank API 실응답`).

---

## 5. ‘근거 점검 점수’ 산식 (Citation Lens 자체 지표)

GenRank.com 점수와 무관한 투명한 자체 지표(0–100)입니다. 보고서 상단에 산식이 함께 표시됩니다.

| 항목 | 배점 | 계산 |
| --- | --- | --- |
| 출처 인용 비율 | 15 | 출처를 인용한 답변 수 ÷ 응답한 AI 수 |
| 출처 다양성 | 20 | `min(1, 고유 출처 수 ÷ (응답 AI 수 × 2.2))` |
| 1차 출처 비중 | 25 | `min(1, (공공+언론+참고자료) 인용 ÷ 전체 인용 ÷ 0.30)` |
| 교차 인용 비율 | 20 | 2개 이상 AI가 함께 본 출처 수 ÷ 고유 출처 수 |
| 쏠림 완화 | 15 | `1 − (가장 많이 인용된 출처의 인용 ÷ 전체 인용)` |

등급: A(≥82) · B+(≥74) · B(≥66) · C+(≥57) · C(≥46) · D+(≥36) · D(＜36). 라벨: 탄탄함 / 부분 확인 필요 / 근거 엷음 / 근거 취약.

> 해석 주의: 질문 하나의 표본은 AI당 답변 24개 내외로 작습니다(GenRank도 질문 단위 수치는 방향성으로 읽으라고 안내). 점수는 “이 질문의 근거가 얼마나 교차 확인 가능한가”를 빠르게 보는 참고 지표입니다.

---

## 6. 안정성·보안

- **키 비공개**: 서버 메모리(또는 환경변수)에만 보관. `/api/status`·화면·localStorage·캐시 어디에도 키를 기록하지 않으며, 로그에도 남기지 않습니다. 화면 연결 해제(`DELETE /api/key`) 즉시 메모리에서 지웁니다.
- **프록시 화이트리스트**: `/api/genrank/*`는 문서에 있는 GET 경로(`categories*`, `questions/*/results`, `sources`, `models`, `runs`, `methodology`, `regions`, `entities/search|overview`)만 허용하고, 쿼리 파라미터·`language`(ko/en/ja)를 검증합니다.
- **링크 검증 SSRF 방지**: http/https만, `localhost`·`.local`·`.internal`, 사설/링크로컬 IP(리터럴·DNS 해석 결과 모두), 리다이렉트 대상까지 차단. 최대 12 URL, 동시 4, URL당 5초 타임아웃, 응답 64KB까지만 읽어 `<title>`을 추출합니다.
- **오류 처리(안내 + 재시도 버튼)**: 키 없음(401 `NO_KEY`), 잘못된 키(GenRank 401), 한도 초과(429 `RATE_LIMITED`/`QUOTA_EXCEEDED` + `Retry-After` 초 안내), 인덱스 지연(503), 빈 검색 결과(결과 0건 안내 + 같은 단어로 다시 검색), 빈 질문 결과(`EMPTY`), 네트워크 오류(`NETWORK`), 15초 응답 시간 초과(`TIMEOUT`), 절전 서버 지연(로딩 6초 뒤 “Render 무료 서버가 절전에서 깨는 중일 수 있습니다” 안내)을 화면 문구로 안내합니다. 실패한 검색·질문 목록·보고서·첫 화면 실응답·링크 검증에는 각각 **다시 시도 버튼**이 붙고, 실시간 질문 결과는 로컬 캐시로 폴백합니다. `tests/verify.py`가 모의 업스트림으로 429·빈 결과·재시도 회복까지 검증합니다.
- **링크 검증의 한계**: 외부 사이트가 자동 요청을 거부(403/429)하면 ‘거부’로 표시됩니다. 같은 주 GenRank.com 자체가 Vercel 보안 페이지를 반환하면 ‘거부 429’로 표시될 수 있습니다(정상 동작).
- **검색 노출**: `/`와 체험 질문 `/q/{slug}`는 서버에서 **SSR HTML**(본문·제목·설명·og:image·canonical·JSON-LD)을 넣어 응답합니다. `robots.txt`·`sitemap.xml` 제공, noindex 없음. 실시간 전용 질문은 클라이언트 렌더(초기 HTML에 로딩 문구) 후 메타를 갱신합니다.
- **접근성**: 시맨틱 `<details>` 아코디언, 체크박스 라벨, 표 머리글, 스킵 링크, `focus-visible`, `prefers-reduced-motion` 대응.

---

## 7. 폴더 구조

```
monetization/genrank-citation-lens/
├── index.html          # 앱 셸 + 다이얼로그 + 메타/JSON-LD + 스크립트 로드 (SSR 시 서버가 본문·메타 주입)
├── style.css           # 편집·포렌식 디자인 시스템 (종이/잉크/주홍, Noto Serif·Sans CJK KR, 모바일 대응)
├── lens-core.js        # UMD: 출처 분류·지표·발견/체크리스트 생성·보고서/랜딩 HTML 렌더 (브라우저+서버 공용)
├── demo-data.js        # UMD: 2026-52주 공개 에디션 스냅샷 3문항 + 주간 출처 지수 기준선
├── app.js              # 라우터·상태·실시간 API 검색/분석·링크 검증·체크리스트/저장/클립보드·다이얼로그
├── server.js           # Node 무의존성 서버: GenRank 프록시·키 보관·링크 검증·SSR·sitemap/robots
├── package.json        # start/check 스크립트 (dependencies 없음)
├── favicon.svg · og.png
├── docs/
│   ├── screenshots/    # 데스크톱 1440·모바일 390·실시간 흐름·주간 diff 검수 스크린샷 (README에 embed)
│   └── verify-result.json
├── tests/
│   └── verify.py       # Playwright 로컬 E2E 검수 (86개 체크 + 모의 GenRank 업스트림으로 실시간·429·빈 결과 흐름 검증)
└── README.md
```

### 테스트 실행 (선택)

```bash
node --check server.js && node --check app.js && node --check lens-core.js && node --check demo-data.js
python3 tests/verify.py     # Playwright Chromium 필요, docs/screenshots/ 갱신
```

`tests/verify.py`는 모의 GenRank 업스트림(`GENRANK_API_BASE` 환경변수)으로 키 연결 → 첫 화면 실응답 질문 → 카테고리 검색 → 질문 목록 → 실시간 보고서(원문·출처·기준선 비교) → 429 한도 초과·빈 결과 안내와 재시도 → 연결 해제까지 검증하고, 체험 모드에서는 한 줄 발견·GenRank 링크·브리프 복사·주간 변화(diff)를 검증합니다(86개 검사).
`GENRANK_API_BASE`는 테스트 전용이며 기본값은 `https://www.genrank.com/api/v2`입니다.

---

## 8. 배포 안내

### 실제 배포 (2026-12-22)

| 항목 | 내용 |
| --- | --- |
| 공개 배포 | <https://citation-lens.onrender.com> — Render Web Service `citation-lens` (Singapore, 무료 플랜) |
| 소스 저장소 | <https://github.com/wonjin990101-afk/won.jin/tree/main/citation-lens> (공개) |
| Render 설정 | Root Directory `citation-lens` · Build `node --check server.js` · Start `node server.js` · 환경변수 `GENRANK_API_KEY`(Render 대시보드에만 저장, 저장소·화면에 없음) |
| 정적 체험판 | <https://wonjin990101-afk.github.io/won.jin/citation-lens/> — GitHub Pages, 체험 모드(해시 라우팅 `#/q/{slug}`)만 동작 |
| 시연 영상 | <https://youtu.be/T6kw-kn46Tw> (1:56, 나레이션·한국어 자막 오버레이) |

- **무료 인스턴스 절전**: Render 무료 웹 서비스는 15분 이상 요청이 없으면 잠들어 첫 요청이 50초 이상 걸립니다. 공모전 결과 발표(2027-01-19) 전까지 작업 공간의 5분 간격 상태 점검(`scheduled-actions/🌐-citation-lens-배포-깨어-있기`)이 `/api/status`를 호출해 깨어 있게 유지합니다.
- **Node 서버 배포(일반)**: Render / Railway / Fly.io / 자체 VPS 등에서 `node server.js` 실행. 환경변수: `GENRANK_API_KEY`(없으면 체험 모드로 열리고 화면에서 키 연결 가능), `PORT`(플랫폼이 지정). HTTPS 종료는 플랫폼 프록시가 처리하며 `X-Forwarded-Proto`/`Host`를 사용해 canonical·og:url을 생성합니다.
- **정적 호스팅만 쓰는 경우**(GitHub Pages 등): `index.html`이 `*.github.io` 호스트를 감지해 해시 라우팅 체험 모드(`#/q/{slug}`)로 동작합니다. API 연결·링크 검증·서버사전렌더(SSR)는 Node 서버 배포에서만 동작합니다.
- 공모전 제출: 공개 배포 주소 + GitHub 공개 저장소의 커밋 주소 + 시연 영상(YouTube 등 공개) + 작품 이름·설명. **저장소에 API 키를 올리지 마세요.**

---

## 9. 공모전 제출 현황

- 참가 번호 `0378` · 개발 트랙 · 마감 2027-01-11 (예선 통과 발표 2027-01-05, 최종 발표 2027-01-19).
- 제출 항목: 작품 이름 / GitHub 커밋 주소 / 배포 주소 / 시연 영상 주소 / 설명(2,000자 이내) / 쓴 AI 도구와 남의 자료.
- 배포·영상·설명 준비 완료 후 제출하면 AI 심사위원 6명의 **1차 점수와 심사평**이 제출 화면과 작품 페이지에 나옵니다. 마감 전까지 고쳐서 다시 낼 수 있고, 마지막에 낸 작품을 심사합니다.
- 시연 영상 제작: `docs/demo-video/record_demo.py`가 실제 배포본을 Playwright로 녹화하고 `docs/demo-video/audio/s1~s8.mp3`(AI 음성 합성 나레이션)와 자막 오버레이를 얹습니다.

---

## 10. 제작·데이터 고지

- **데이터 출처**: GenRank.com ([genrank.com/ko-kr](https://www.genrank.com/ko-kr)) — 공개 질문 페이지 3곳(2026-52주, 2026-12-20 측정, 방법론 v7.2)과 공개 출처 지수 2026-52주. 라이선스 안내에 따라 출처를 표기했으며, GenRank.com의 점수·순위를 재가공한 것이 아니라 인용 목록을 분류·분석한 것입니다.
- **GenRank.com 비보증 고지**: 이 서비스는 GenRank.com의 공식 발표나 보증이 아니며, 어떤 브랜드·순위도 평가·보증하지 않습니다. AI 추천 순위를 품질·판매 순위처럼 표현하지 않습니다.
- **제작 도구**: 코드·문구·디자인은 AI 코딩 도구(Claude)와 함께 작성했습니다. 출처 분류 규칙·점수 산식·화면 구성은 이 서비스 목적에 맞게 직접 설계했습니다. 외부 이미지·폰트 파일 없이 시스템 폰트(Noto Serif/Sans CJK KR 등)와 자체 SVG/Pillow 생성 `og.png`만 사용합니다.
- **시연 영상**: 실제 배포본 화면을 Playwright로 녹화하고, AI 음성 합성 나레이션과 자막 오버레이, 생성형 AI 도구(Claude)로 만든 설명 문구를 사용했습니다. `docs/demo-video/`에 스크립트·음성 파일이 있습니다.
- **한계**: 질문 단위 표본이 작아 방향성 지표입니다. 인용 유형은 API가 null일 때 추정이며 화면에 ‘추정’으로 표시됩니다. 데모의 일부 출처는 공개 페이지 접힘으로 생략(상단 안내). 링크 검증은 서버 네트워크 환경에 따라 사이트가 요청을 거부할 수 있습니다.
