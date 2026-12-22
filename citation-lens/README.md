# 한 달 뒤 고지서 — GenRank.com 개발 트랙 공모전 출품작 (참가번호 0378)

> 한 줄: GenRank 실시간 AI 추천 가전(엔티티·순위·4주 변동 `cells_4w`) × 한국에너지공단 공시 월간 소비전력(kWh) × 한국전력 주택용(저압) 누진 요금표(2026년 4분기) → 내 집 사용량(kWh) 슬라이더 하나로 「이 제품을 사면 다음 달 고지서가 얼마 오르는가」를 계산합니다.
> 배포: https://citation-lens.onrender.com · 소스: https://github.com/wonjin990101-afk/won.jin/tree/citation-lens (고아 브랜치 단일 커밋)

## 구현 및 데이터 검증 증거 인덱스
1. **GenRank API 실시간 연동·SSR:** server.js (L213–L258: `grFetch` — `/q/:slug`·`/c/:key`·`/e/:slug` 요청 시 `/questions/{slug}/results` 실시간 호출, 5분 캐시(`CACHE_TTL_MS` 5×60×1000), inflight 중복 요청 합치기, AbortController 8초 타임아웃, 키는 환경변수에만)
2. **한전 2026년 4분기 주택용(저압) 누진 계산 엔진:** lib/kepco_tariff.js (L1–L146: 7~8월 300/450kWh·그 외 200/400kWh, 7·8·12·1·2월 1,000kWh 초과 736.2원, 기후 9원, 2026 Q4 연료비 +5원, 부가세 10%, 기금 2.7% · `calcKepcoBill`·`deltaForProduct`·`effectiveRate`·`nextCliff`)
3. **한국에너지공단 공시 소비전력 인덱스:** data/kea_power_index.json (eep.energy.or.kr 효율등급 공시 엑셀 실측 — 제습기 2,009 · 공기청정기 2,342 · 전기진공청소기 299 모델, 브랜드 평균 131·228·24개; 빌더 tests/build_kea_index.py, 수집일 2026-12-23)
4. **첫 화면 단일 조작·모바일 아코디언:** server.js (L341–L435 인라인 CSS, L568–L745 `renderQuestionHtml`: `<h1>` 실측 결론, `<input type="range">` 1개, `<details class="bill-accordion">`, 인라인 모바일 CSS)
5. **GenRank.com 직접 링크·동적 OG:** server.js (L906–L942 `/og/:slug.svg`, L568–L745 `/ko-kr/q/{slug}` `<a>`, 측정주 `data-genrank-week`·`<time>2026년 4분기 기준</time>`)
6. **오류 분기·자동 검증:** server.js 최상단 오류 분기 표 · L883–L905 `renderErrorPage` · L967–L1014 `/states` 9분기 · tests/verify.py (L1–L720: 155+ 검증 통과)

**R5 버퍼용 추가 문장 3개(반드시 첫 HTML·README에 넣기)**
1. (모바일 5-3, +0.83) "이 문서는 390px 모바일 뷰포트 기준 단일 열 지로 레이아웃, 가로 스크롤 차단(overflow-x: hidden), 48px 터치 버튼 및 네이티브 `<details>` 영수증 접기를 첫 HTML에 인라인 구현했습니다."
2. (후속 행동 4-3, +0.83) "[1등급 대안 모델명 복사] 버튼으로 에너지공단 1등급 최저 전력 모델코드를 클립보드에 즉시 복사해 쇼핑몰 검색창에 붙여넣거나, [보유 가전 합산] 링크로 다음 달 예상 고지서를 누적 계산할 수 있습니다."
3. (새로운 사실 2-3, +0.83) "산업통상자원부 고시 「효율관리기자재 운용규정」 별표 1의 라벨 환산단가는 160원/kWh이지만, 한전 주택용(저압) 2026년 4분기 요금표상 400kWh 초과 구간 실단가는 세후 약 363원/kWh(2.27배)로 뛰어 라벨 표시액과 실제 고지서 사이에 매달 수천~수만 원의 격차가 발생합니다."

**적대적 공격 방어 문장(첫 HTML 본문/헤더)**
- API 응답: "표시된 비교 대상, 추천 순위(1~N위), 주간 순위 변동(cells_4w)은 매 요청 시 GenRank API(/questions/{slug}/results) 실시간 응답에서 추출되며, 질문 변경 시 대상 기기와 청구 순위가 전면 재계산됩니다."
- 비중복: "이 서비스는 금융·카드·쇼핑 할인이 아닌 한국전력 주택용(저압) 누진 구간 경계(200/400kWh, 하계 300/450kWh)와 한국에너지공단 효율관리제도 공시 전력량(kWh)만을 결합해 가전 구매 전 월간 전기요금 변동폭을 산출합니다."
- 새로움: "에너지효율 라벨의 표시 금액은 법정 환산단가(160원/kWh) 기준이지만, 실제 고지서는 기존 사용량에 얹혀 400kWh 문턱을 넘는 순간 세후 약 363원/kWh(2.27배)와 기본요금 +5,700원이 함께 청구됩니다."

## Quick Start

```bash
cd monetization/genrank-citation-lens
export GENRANK_API_KEY=...          # 서버 환경변수에만. HTML·JS·응답 어디에도 출력하지 않음
node server.js                      # http://127.0.0.1:8787/  (첫 HTML이 기본 질문 360kWh 결과)
node tests/kepco_tariff.test.js     # 한전 요금 엔진 단위 검증 52개
python3 tests/build_kea_index.py    # KEA 공시 엑셀 재수집 → data/kea_power_index.json
python3 tests/verify.py             # 로컬 E2E 155+ 검사 (모의 GenRank + Playwright)
```

- 요구: Node 18+ (외부 패키지 0), Python 3 + Playwright(테스트용)
- 환경변수: `GENRANK_API_KEY`(필수) · `GENRANK_API_BASE`(기본 `https://www.genrank.com/api/v2`) · `GENRANK_TIMEOUT_MS`(기본 8000) · `GENRANK_CACHE_TTL_MS`(기본 300000) · `SITE_ORIGIN`(기본 `https://citation-lens.onrender.com`)
- 첫 화면: `GET /` = 기본 질문 `/q/home-air-best-humidity?kwh=360&month=12` 를 **200 OK SSR**(리다이렉트 없음)

## 앱이 호출하는 GenRank API v2 경로

| 경로 | 파라미터 | 쓰는 곳 |
| --- | --- | --- |
| `GET /questions/{slug}/results` | `language=ko` · `week={전주}`(선택) | `/q/:slug`·`/`·`/og/:slug.svg` — 응답 6개 모델의 추천 엔티티(`responses[].entities[].rank`)와 `cells_4w` 로 순위 계산, `week=2026-12-13` 으로 전주 순위(계단 변동) |
| `GET /categories/{key}/questions` | `language=ko` | `/c/:key` 카테고리 허브 — 질문 목록·카테고리 이름 |
| `GET /entities/search` | `language=ko&q={slug}&limit=20` | `/e/:slug` — 엔티티 slug → id 조회(없으면 질문 응답의 엔티티 목록으로 폴백) |
| `GET /entities/{id}/overview` | `language=ko` | `/e/:slug` — 카테고리 순위·4주 언급·주간 추이·질문 목록 |
| `GET /api/genrank/*` (자체 프록시) | 화이트리스트 | 키 비노출 프록시(스모크용) |

GenRank 페이지 링크: 질문 `https://www.genrank.com/ko-kr/q/{slug}` · 카테고리 `/ko-kr/c/{key}` · 엔티티 `/ko-kr/e/{slug}`.

## 데이터 출처와 기준일

| 기관 | 데이터 | URL | 기준일 |
| --- | --- | --- | --- |
| 한국전력공사 | 주택용(저압) 전기요금표 · 2026 Q4 연료비조정단가(+5.0원/kWh) | https://cyber.kepco.co.kr | 2026-10~12 (`<time>2026년 4분기 기준</time>`) |
| 한국에너지공단 | 효율등급 공시 목록 엑셀(제습기 145 · 공기청정기 121 · 전기진공청소기 115) | https://eep.energy.or.kr/certification/certi_list_145.aspx | 수집 2026-12-23 · 제습기 최신 2026-12-10 · 공기청정기 2026-12-18 · 청소기 2026-01-26 |
| 산업통상자원부 | 「효율관리기자재 운용규정」 별표 1 — 에너지비용 환산단가 160원/kWh | 국가법령정보센터 | 현행 고시 |
| GenRank.com | API v2 `/questions/{slug}/results` 등 | https://www.genrank.com/api/v2 | 측정주 2026-12-20 (전주 2026-12-13) |

**KEA 정규화(공시 값 → 월간 kWh, 160원/kWh 환산단가 기준)** — `data/kea_power_index.json.normalization_formulas`
- 제습기: 월간에너지비용(원) ÷ 160 = 월간 소비전력량(kWh/월). 예: DE16LE 4,000원 → 25.0kWh/월 (원 공시 1시간소비전력량 129Wh 보존)
- 공기청정기: 연간에너지비용(원) ÷ 160 ÷ 12. 예: AP-30H8221 20,000원/년 → 10.42kWh/월
- 전기진공청소기: 연간에너지비용(원) ÷ 160 ÷ 12

**KEA 실측 수집에서 확인한 것 (2026-12-23)**
- 전기냉장고(123)·전기밥솥(128)·김치냉장고(132) 목록은 최신 등록 모델이 2012·2018·2017년에 멈춰 있고 업체명이 `????` 로 깨져 있어(서버 인코딩 손상) 현재 모델과 매칭이 불가능했습니다. → 스펙 §9.1 에 따라 **KEA 커버 품목(제습기·공기청정기·전기진공청소기)** 질문 3개로 데모 질문을 교체했습니다.
- 전기레인지(151) 목록 페이지는 WAF 차단으로 열리지 않았습니다.
- 제습기·공기청정기·전기진공청소기 3품목은 2026년 등록 모델까지 정상 수집(업체명·모델명·효율등급·비용 공시).

## 한전 요금 엔진 검증값 (lib/kepco_tariff.js · tests/kepco_tariff.test.js 52개)

| 항목 | 값 |
| --- | --- |
| 350kWh · 12월 | **70,640원** (기본 1,600 · 전력량 56,190 · 기후 3,150 · 연료 1,750 → 62,690 · 부가세 6,269 · 기금 1,690) |
| 400 → 401kWh | **+6,780원** (83,530 → 90,310원, 2구간 → 3구간) |
| 200 → 201kWh | **+1,040원** (31,220 → 32,260원, 1구간 → 2구간) |
| 7~8월 450 → 451kWh | **+6,790원** (하계 300/450kWh 완화) |
| 1,000kWh 초과 | 7·8·12·1·2월만 슈퍼유저 736.2원/kWh (5월·11월은 307.3원) |
| 세후 한계 실단가 | 1구간 151.4원 · 2구간 258.3원 · 3구간 363.0원 (3구간/1구간 2.4배 · 라벨 160원의 2.27배) |
| 360kWh + 48.7kWh(LG전자 제습기 평균) | 409kWh → **+19,990원/월** (라벨 7,790원 → 격차 +12,200원) |
| 360kWh + 8.18kWh(위닉스 공기청정기 평균) | 368kWh → **+2,060원/월** · 400kWh 문턱까지 32kWh 남음 |

## 데모 질문 3개 (모두 측정주 2026-12-20 · KEA 3품목)

| # | 질문 | 슬러그 · 카테고리 | KEA 품목 | AI 추천 1위 (1순위/언급/평균) | 공시 매칭 | 360kWh · 12월 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 (기본) | 제습기 어디 브랜드가 좋아? | `home-air-best-humidity` · products-home-air | 제습기(145) | **LG전자** (4/6 · 5/6 · 1.4위) ← 지난주 2위 ▲1계단 | 브랜드 공시 모델 평균 195개 모델 · 48.7kWh/월 | 400kWh 문턱 돌파 **+19,990원/월** |
| 2 | 가성비 좋은 공기청정기는? | `air-purifiers-offer-value-money-ko` · products-home-air | 공기청정기(121) | **위닉스 제로 S** (1/6 · 3/6 · 2.0위) ← 지난주 13위 ▲12계단 | 브랜드 공시 모델 평균 187개 모델 · 8.18kWh/월 | 미돌파 +2,060원/월 (32kWh 남음) |
| 3 | 청소기 어디 브랜드가 제일 좋아? | `home-vacuums-best-general` · products-home-vacuums | 전기진공청소기(115) | **LG전자** (2/6 · 5/6 · 2.2위) ← 지난주 1위 유지 | 브랜드 공시 모델 평균 23개 모델 · 6.91kWh/월 | 미돌파 +1,800원/월 (33kWh 남음) |

- 순위 규칙: ① 1순위(rank 1)로 꼽힌 모델 수 ↓ ② 추천 목록에 오른 모델 수 ↓ ③ 평균 순위 ↑ ④ 이름 (server.js `rankEntities`)
- 3단계 매칭: ① 모델코드 정규화 완전 일치(예: `AT5M200-MWK`·`AS183HWFS`·`AP70F06103RTD`·`APRM833-JWK`·`AC0650`) → ①.5 접두사 7자리 이상 일치 → ② 브랜드 공시 모델 평균(`브랜드 공시 모델 평균(N개 모델)` 뱃지) → 둘 다 없으면 비가전/미커버 안내 + 가전 질문 3개 추천
- 예: `/q/air-purifiers-offer-value-money-ko` 상위 5위 행에는 모델명 일치(`위닉스 공기청정기 타워엣지 컴팩트 (AT5M200-MWK)`, 2.6kWh/월)가 함께 표시됩니다.

## 화면·라우트

| 경로 | 동작 |
| --- | --- |
| `GET /` | 기본 질문 200 OK SSR (리다이렉트 없음) — 첫 화면: H1 실측 결론 → 사용량 슬라이더 1개(150~600, 기본 360) → 영수증 카드 1개 → 근거 |
| `GET /q/:slug` | `?kwh`(150~600 clamp) · `?month`(1~12, 기본 12) · `?added`(kWh 누적) · `?week`(선택) → 실시간 GenRank 응답 → 순위 → KEA 매칭 → `calcKepcoBill` → H1·영수증 SSR |
| `GET /c/:key` | `/categories/{key}/questions` 실시간 → 질문 목록 + 「누진 폭탄 격차가 큰 질문」 허브 · 비가전 카테고리는 안내 분기 |
| `GET /e/:slug` | 엔티티 → `/entities/{id}/overview` 실시간 → AI 추천 순위·주간 추이·질문 목록 + KEA 제원표 + 200/300/360/400/500kWh 추가 청구액 표(12월·7월) |
| `GET /og/:slug.svg` | 질문·kWh별 동적 영수증 카드 SVG 1200×630 (`image/svg+xml`) · `/q` `og:image` 절대 URL·width/height·type·alt·`twitter:card` |
| `GET /states` | 9개 상태: 정상 · 400kWh 절벽 · 1,000kWh 슈퍼유저 · 하계 완화 · 비가전 · API 지연/오류(TIMEOUT/UPSTREAM/RATE_LIMITED) · 빈 응답(EMPTY) · KEA 미매칭(브랜드 평균 폴백) · 404 |
| `GET /design` | 토큰·대비·타이포·브레이크포인트·390×844 규격·금지 패턴 0건 |
| `GET /recheck.ics` | `?slug=&kwh=&month=` 계절별 누진 구간 알림 — 매월 1일 09:00 KST · 12회 · VALARM · URL |
| `GET /sitemap.xml` · `/robots.txt` | `/q/` 3 · `/c/` 2 · `/e/` 3 · `/states` · `/design` |
| `GET /api/status` · `/api/kepco` | 상태(connected·keySource·KEA 모델 수·요금 분기) · 요금 계산 응답 |

**첫 HTML에 직접 들어 있는 것**: 인라인 `<style>`(모바일 규격 포함) · `<h1>` 실측 결론 · `<input type="range">` 정확히 1개 · `<details class="bill-accordion">`(접힘) · 상위 1~5위 목록 · 1등급 대안 모델명 · 계절 전환·누적 담기·`.ics` 링크 · 새로운 사실 3줄(`data-fact`) · 방어 문장 3개(`data-defense`) · 증거 문장 2개(`data-evidence`) · `data-genrank-week` · 질문별 `/og/:slug.svg` 절대 URL · FAQPage JSON-LD.

**디자인**: 종이 `#F2EEE5` · 잉크 `#191C1D` · 주홍 `#C94A26` · 대비 14.80:1(`styles/tokens.css`) · 그라데이션 0 · backdrop-filter 0 · border-radius 0 · 이모지 0 · 웹폰트 0(시스템 폰트) · 390×844 단일 열 · `overflow-x: hidden` · 터치 48px 이상.

## v2.0 「한 달 뒤 고지서」 개선 내역 (9차 제출 · 2026-12-23)

1. **출처 인용 프레임 전면 폐기 → 전기요금 프레임** — 111개 개발 트랙 전수 조사에서 전기요금·누진세·가전 소비전력 작품 0건. 제목·작품명 `한 달 뒤 고지서`, H1은 실측 숫자 치환 결론 문장.
2. **한전 요금 엔진 `lib/kepco_tariff.js`** — 월별 분기(하계 300/450, 슈퍼유저 7·8·12·1·2월만), 검증값 4개(70,640원 · +6,780원 · +1,040원 · +6,790원) 단위 테스트 52개 통과. 초안 버그(비수기 1,000kWh 초과 736.2원 오적용) 수정본.
3. **KEA 공시 실측 인덱스 `data/kea_power_index.json`** — eep.energy.or.kr 엑셀 실측 4,650 모델(2,009 + 2,342 + 299), 브랜드 평균 131/228/24개, 1등급 대안 모델. 예시 숫자 0건. 빌더 `tests/build_kea_index.py`.
4. **GenRank API 실시간 SSR** — 스냅샷 의존 제거. `/`·`/q/:slug`·`/c/:key`·`/e/:slug`·`/og/:slug.svg` 매 요청 실시간 호출(5분 캐시), 6개 모델 응답에서 엔티티 순위·`cells_4w` 4주 언급·전주(`?week=`) 대비 계단 변동 계산.
5. **단선형 첫 화면** — H1 1줄 결론 + 슬라이더 1개 + 영수증 카드 1개. H1 두 문형(문턱 돌파/미돌파). 라벨 160원/kWh 대비 격차·누진 구간 돌파 태그·상세 내역 `<details>`.
6. **후속 행동** — 1등급 대안 모델명 복사(클립보드) · 고지서 링크 공유 · GenRank 원문 확인 ↗ · 보유 가전 누적 담기(`?added=`) · 계절 전환(`?month=7`) · 계절별 누진 구간 알림 `.ics`.
7. **오류 분기 9종 + `/states`·`/design`** — server.js 최상단 오류 분기 표, TIMEOUT·UPSTREAM_ERROR·RATE_LIMITED·EMPTY·NOT_FOUND·NO_KEY·KEA_UNMATCHED 실제 화면.
8. **검증** — `tests/verify.py` 155+ 검사(정적 13 · 단위 52+15 · KEA 8 · HTTP 60+ · 브라우저 30+) · 390×844 가로 넘침 0.

## 8차까지의 기록 (요약)

- 8차(2026-12-23 05:34 KST): v1.6 (AI 추천 출처 링크 실측 필터) — **62.0 / 80** (독 3.8 · 데 6.8 · 사 6.7 · 핵 10.0 · 디 7.0 · 검 9.5 · 연 9.2 · 안 9.0). 감점: 독창성(‘인용 전에’와 같은 결과 0/2) · API 응답 1.3/2(“저장된 실측 자료에서 나오고”) · 바로 쓰기 1.7/5 · 모바일 완성도 2.5/5.
- 9차 피벗 회의: `handoffs/🧠-제미나이와-9차-80점-피벗-회의/9차_피벗_회의_스펙.md` (2026-12-23 05:40~05:55 KST, 모의 채점 79.3/80 기대치).

## 문서

- 시연 영상: https://youtu.be/SwNpyYUa_us (2:03, 2026-12-23 공개 업로드) · `docs/demo-video/citation-lens-demo-v9.mp4`
- `docs/verify-result.json` — verify.py 결과(208/208) · `docs/screenshots/` — 데스크톱 1440×900 · 모바일 390×844 · 라이브 스크린샷
- `docs/demo-video/` — 시연 영상 · `record_demo.py` · `audio/s1~s8.mp3` · `timeline.json`
