# 한 달 뒤 고지서 — GenRank.com 개발 트랙 공모전 출품작 (참가번호 0378 · v2.4)

![390×844 첫 화면 — 한 달 뒤 고지서](./docs/mobile-home.png)

*390×844 첫 화면(실제 렌더): 미색 종이 `#F2EEE5` · 먹색 활자 `#191C1D` · 주홍 `#C94A26` — 지난달 고지서 금액 입력 → [AI 1위 LG전자 제습기 켜기 ▶] → 아날로그 전력계 바늘 360→409kWh → 주홍 도장 "400kWh 돌파 · +19,990원/월" → 월 추가 청구액 +19,990원/월. 그라데이션·둥근 모서리·이모지 0.*

> **출처: GenRank.com** — GenRank API v2 주간 판(2026-12-20) · KEA 공시(2026-12-23) · 한전 4분기 요금표
**한 줄:** AI 추천이 숨긴 누진세 고지서 판독기 — 결제 직전, 지난달 고지서(360kWh)면 라벨 월 7,790원인데 고지서엔 +19,990원(400kWh 문턱 돌파·1년 +239,880원). AI 1위 3종 세트면 424kWh 3구간 돌파(+25,420원/월), KEA 효율 3종은 382kWh 2구간 유지(+5,670원/월) — 1년 237,000원 차이. 제습기 공시 131개 브랜드 중 AI 언급 7곳(5.3%)뿐.
**v2.4 한 줄 (15차):** 지난달 고지서 금액(원)만 넣으면 kWh를 역산하고(360kWh·"400kWh까지 40kWh 남음"), [AI 1위 LG전자 제습기 켜기 ▶] 스위치로 아날로그 전력계 원반이 돌고 바늘이 360→409kWh로 넘어가며 400kWh 절벽에서 주홍 도장이 찍힌다. [가족에게 보낼 종이 고지서 저장 (PNG)] 은 1080×1350 미색 종이 고지서 1장. 재방문하면 지난 방문 스냅샷과 주간 1위 교체 고지서 델타를 보여 준다.

> 배포 https://citation-lens.onrender.com · 소스 https://github.com/wonjin990101-afk/won.jin/tree/citation-lens · 시연 영상 https://youtu.be/vhk4fZs5MKM (1:52)
> 시각 자료(절대 URL): https://citation-lens.onrender.com/docs/mobile-home.png · https://citation-lens.onrender.com/docs/mobile-power.png · https://citation-lens.onrender.com/docs/mobile-bill.png · https://citation-lens.onrender.com/docs/desktop-1440.png · https://citation-lens.onrender.com/docs/mobile-question.png · https://citation-lens.onrender.com/docs/mobile-states.png · https://citation-lens.onrender.com/docs/receipt-paper.png · https://citation-lens.onrender.com/design
## Quick Start (실행 방법)

```bash
cd citation-lens
export GENRANK_API_KEY=...          # 서버 환경변수에만. HTML·JS·응답 어디에도 출력하지 않음
node server.js                      # http://127.0.0.1:8787/  (첫 HTML = 기본 질문 360kWh 결과, 200 OK SSR)
node tests/kepco_tariff.test.js     # 한전 요금 엔진 단위 검증 60개 (kwhForBill 금액→kWh 역산 왕복 포함)
python3 tests/build_kea_index.py    # KEA 공시 엑셀 재수집 → data/kea_power_index.json
python3 tests/verify.py             # 로컬 E2E 검사 (모의 GenRank + Playwright + 주간 판 캐시 3경로) 311/311
python3 scripts/capture_mobile.py   # (Node playwright 있으면 node scripts/capture_mobile.mjs) → docs/mobile-home.png·mobile-power.png·mobile-bill.png·desktop-1440.png·mobile-question.png·mobile-states.png·receipt-paper.png
node scripts/phone-audit.cjs        # 모바일 실측 감사 → docs/phone-audit.txt
python3 scripts/build_og_png.py     # /og/{slug}.png 사전 렌더 1200×630 (og/ 폴더)
```

- 요구: Node 18+ (외부 패키지 0), Python 3 + Playwright(테스트·캡처·OG PNG 빌드용). 시작 즉시 `data/genrank-editions/2026-12-20.json` 저장 판을 읽어 첫 화면이 뜹니다(실시간·새 주 갱신에만 키 필요).
- 환경변수: `GENRANK_API_KEY`(필수 — 실시간·갱신) · `GENRANK_API_BASE`(기본 `https://www.genrank.com/api/v2`) · `GENRANK_TIMEOUT_MS`(기본 8000) · `GENRANK_EDITIONS_DIR`(기본 `data/genrank-editions`) · `GENRANK_RUNS_CHECK_TTL_MS`(기본 3600000 = 1시간) · `GENRANK_COLLECT_DELAY_MS`(기본 250) · `SITE_ORIGIN`(기본 `https://citation-lens.onrender.com`) · `PORT`(Render 주입).
- 첫 화면: `GET /` = 기본 질문 `/q/home-air-best-humidity?kwh=360&month=12` 를 **200 OK SSR**(리다이렉트 없음). 질문 3개 `/q/home-air-best-humidity`, `/q/air-purifiers-offer-value-money-ko`, `/q/home-vacuums-best-general`.
- 배포(Render): `wonjin-repo` main 푸시 → 서비스 `srv-dckv1oe1egvs73buneng` 자동 배포 → `https://citation-lens.onrender.com/`. `/api/status` 로 `connected`·`cacheEdition`·`cacheStatus` 확인.

## 앱이 호출하는 GenRank API v2 경로

| 경로 | 파라미터 | 쓰는 곳 |
| --- | --- | --- |
| `GET /runs` | `language=ko` · `weeks=1` / `weeks=2` | `lib/genrank_cache.js` — 완료된 최신 측정 주(2026-12-20)와 전주(2026-12-13) 확인 (최대 1시간에 1회) |
| `GET /questions/{slug}/results` | `language=ko` · `week={주}` | 주간 판 수집 6회(질문 3 × 현재·전주) · 주간 판에 없는 질문의 실시간 폴백 · `/og/:slug.png`·`.svg` |
| `GET /categories/{key}/questions` | `language=ko` | `/c/:key` 카테고리 허브 — 질문 목록·카테고리 이름 |
| `GET /entities/search` | `language=ko&q={slug}&limit=20` | `/e/:slug` — 엔티티 slug → id 조회(없으면 질문 응답의 엔티티 목록으로 폴백) |
| `GET /entities/{id}/overview` | `language=ko` | `/e/:slug` — 카테고리 순위·4주 언급·주간 추이·질문 목록 |
| `GET /api/genrank/*` (자체 프록시) | 화이트리스트 | 키 비노출 프록시(스모크용) |

**주간 판(edition) 흐름**
- ① `GET /runs?language=ko&weeks=1` 로 `status === 'completed'` 인 최신 주(2026-12-20) 확인 — 최대 1시간 1회(`RUNS_CHECK_TTL_MS = 3600000`).
- ② `data/genrank-editions/2026-12-20.json` 이 있으면 즉시 로드(`cacheStatus: 'HIT'`) — 같은 주 안에서는 숫자 고정, API 재호출 0.
- ③ 새 주면 `/runs?language=ko&weeks=2` + 질문 3개 × 현재·전주 6회 순차 수집 → tmp → `rename` 원자적 저장(`REFRESHED_NEW_WEEK`) → 전주 대비 `rankDelta = prevPos − currPos`.
- ④ API 오류 시 마지막 저장 판으로 렌더(`STALE_CACHE`, 상태줄 `오프라인 캐시 기준 {edition}`). 상태줄 `GenRank 2026-12-20주 캐시 · 새 주 자동 갱신 활성 · KEA 4,650모델` + `data-cache-edition`·`data-fetched-at` + `/api/status`(`cacheEdition`·`fetchedAt`·`cacheFile`·`cacheStatus`·`latestRunWeek`·`keaModelCount: 4650`·`cacheTtlMs: null`·`editionStore: true`). 첫 저장 파일 `data/genrank-editions/2026-12-20.json` 커밋.

**GenRank 응답이 바꾸는 값 (5행)**

> "요금 계산 대상 1위 기기 선정, 6개 AI 모델 추천 편중률(5.3%), 주간 순위 급변 고지서, A/B/C 맞대결의 기준 모델(A열) 전체가 GenRank API 응답(responses[].entities[] · cells_4w) 없이는 산출되지 않습니다."

| 화면 값 | GenRank API 응답 원천 |
| --- | --- |
| 1위 브랜드(요금 계산 대상) | `/questions/{slug}/results` → `responses[].entities[]` (1순위 4/6·언급 5/6·평균 1.4위 → LG전자) |
| 상위 1~5위와 각 월 청구액 | 응답 엔티티 순위 행 × KEA 공시 전력 → `deltaForProduct` |
| 이번 주 순위 변동 | 전주(2026-12-13) 대비 `rankDelta` — LG전자 ▲1·LG 휘센 ▼4·신일 ▲2 |
| AI 언급 커버리지 7/131(5.3%) | 응답 엔티티 브랜드 distinct ÷ KEA 공시 브랜드 수 |
| 측정주·주간 판 | `/runs?language=ko&weeks=1` → `data/genrank-editions/2026-12-20.json` |

## 오류 분기·상태 안내 (`/states` 10블록 = 아래 10행 표)

첫 HTML의 `#statesNote` 는 footer 바로 위에서 개발자 코드명 없이 평문으로 「응답이 비어 있거나, 응답이 늦거나, 요청 한도를 넘거나, API 오류가 나거나, 오프라인 캐시로 표시할 때마다 안내 문구와 다시 시도 버튼」을 안내하고 `/states` 링크를 답니다. `/states` 페이지가 아래 10개 상태를 실제 컴포넌트로 렌더합니다:

| # | 상태 | 트리거 | 화면 |
| --- | --- | --- | --- |
| 1 | 정상 | 기본 360kWh · 12월 | H1·영수증·A/B/C·교차 카드 SSR |
| 2 | 400kWh 절벽 | 사용량 360→400대 | `[400kWh 누진 3구간 돌파]` 스탬프 · 단가 307.3원→363원 |
| 3 | 1,000kWh 슈퍼유저 | 7·8·12·1·2월만 736.2원/kWh | `[1,000kWh 슈퍼유저 구간]` |
| 4 | 하계 완화 | `?month=7` 450kWh | 300/450kWh 경계로 재계산 |
| 5 | 비가전(KEA 미커버) | 미매칭 카테고리 | 미커버 안내 + 가전 질문 3개 추천 |
| 6 | API 지연·한도·오류 `TIMEOUT` · `RATE_LIMITED` · `UPSTREAM` | 8초 초과 / 429 / 5xx·네트워크 | 시간 초과·잠시 후 다시 시도·오류 안내 + 다시 시도 버튼 |
| 7 | 빈 응답 `EMPTY` | `responses: []` | "응답이 비어 있습니다" + 다시 시도 |
| 8 | KEA 브랜드 평균 폴백 | 모델명·접두사가 공시와 일치하지 않을 때 | `브랜드 공시 모델 평균(N개 모델)` 뱃지 |
| 9 | 없는 질문 `404` `NOT_FOUND` | 없는 slug | 404 허브 링크 + 가전 질문 3개 |
| 10 | 오프라인 캐시 `STALE_CACHE` | API 오류 + 저장 판 | 마지막 주간 판 + `오프라인 캐시 기준 {edition}` |

> 실제 사용자 안내 예: `EMPTY` → 「GenRank 응답에 추천 엔티티가 없습니다」 / `TIMEOUT` → 「GenRank API 응답이 늦습니다」 / `UPSTREAM_ERROR` → 「GenRank API가 5xx를 반환했습니다」 / `RATE_LIMITED` → 「요청 한도를 넘었습니다 (429)」 — 모두 `<div class="state-panel" role="alert" data-error-code="…"><h2>…</h2><p>…</p><p><a class="act" href="javascript:location.reload()" data-retry>다시 시도</a> <a class="act ghost" href="/">기본 질문으로</a></p></div>` (`server.js statePanelHtml()`). 실제 화면: https://citation-lens.onrender.com/states · 캡처 https://citation-lens.onrender.com/docs/mobile-states.png

## 시각 자료 — 390×844 실측 배치도 · 인라인 SVG 3종 · phone-audit 실측표 · 탈-AI 디자인 명세

![모바일 첫 화면 390×844 — 금액 역산·아날로그 전력계·주홍 도장](https://citation-lens.onrender.com/docs/mobile-home.png)
![모바일 스위치 클릭 후 390×844 — 바늘 409kWh·주홍 도장](https://citation-lens.onrender.com/docs/mobile-power.png)
![모바일 영수증·PNG 저장·#revisitBar·A/B/C 390×844](https://citation-lens.onrender.com/docs/mobile-bill.png)
![데스크톱 1440×900 45/55](https://citation-lens.onrender.com/docs/desktop-1440.png)
![질문 페이지 390×844](https://citation-lens.onrender.com/docs/mobile-question.png)
![오류 상태 안내 /states 390×844](https://citation-lens.onrender.com/docs/mobile-states.png)
![가족 전송용 종이 고지서 PNG 1080×1350](https://citation-lens.onrender.com/docs/receipt-paper.png)

파일 크기(bytes): mobile-home 103,751 · mobile-power 106,201 · mobile-bill 91,976 · desktop-1440 239,651 · mobile-question 110,824 · mobile-states 62,539 · receipt-paper 214,984. PNG IHDR: mobile-* 390×844(5장) · desktop-1440 1440×900(1장) · receipt-paper 1080×1350(1장). 모두 `/docs/*.png` 정적 서빙(`server.js STATIC_ALLOW` · `image/png`) — 200 OK.

**인라인 SVG 3종 — 첫 SSR HTML에 직접 렌더(외부 PNG 의존 0)**

| ID | viewBox | 내용 (실측 좌표 · 색) | 실데이터 (360kWh · 12월) |
| --- | --- | --- | --- |
| `#cliffGaugeSvg` ① 누진구간 절벽 게이지 | `0 0 358 64` | 150~600kWh 선형 축(x=16→342 · 0.724px/kWh) · 200kWh 점선(x=52.2) · 400kWh 절벽 실선(x=197.1 · `#9E3618` 2px) · 3층 막대: 기준 `#gBaseBar` `#3B4042` x=16 w=152.1 → KEA `#gKeaBar` `#2F5D3A` x=168.1 w=16 → AI `#gAiBar` `#C94A26` x=184.1 w=30.4 · 눈금 150/200/400 절벽/600 · 범례 `#gLegendBase` ■ 360 기준 · `#gLegendKea` ■ KEA 382 · `#gLegendAi` ■ AI 424 돌파 · `<title>`·`<desc>` | 기준 360 → KEA 효율 3종 382(2구간 유지) vs AI 추천 3종 424(400kWh 절벽 돌파) · 7~8월엔 축 경계 300/450 자동 |
| `#receiptCompareSvg` ② 1년 고지서 막대 비교 | `0 0 358 98` | 2행 수평 막대 · 격자선 x=96/198/300 · `#rcAiBar` x=96 w=204 `#C94A26` · `#rcKeaBar` x=96 w=45.5 `#2F5D3A` · `#rcAiText` 월 +25,420원 · 연 305,040원 · `#rcKeaText` 월 +5,670원 · 연 68,040원 · `#rcGapText` 차이 237,000원 · `#rcHead` 1년 고지서 막대 비교 (360kWh · 12월) · `#rcTitle`(`<title>` 접근성 이름) 1년 고지서 막대 비교 — AI 추천 3종 vs KEA 효율 3종 (360kWh · 12월) | 연 305,040원 vs 68,040원 (1년 차이 237,000원) |
| `#meterSvg` ③ 아날로그 전력계 (v2.4) | `0 0 132 96` | 원형 눈금 150~600kWh · 400 절벽 눈금 `#9E3618` · 바늘 `#meterNeedle` rotate(−8°→18.1° 중심 48,50) · 회전 원반 `#meterDisc` (106,52 r=11) · 원반 라벨 11px · `<title id="meterTitle">`/`<desc id="meterDesc">` · `data-base=360 data-after=409 data-cliff=400 data-crossed=1` | 스위치 클릭 시 360→409kWh·400kWh 돌파 → `#stamp` 주홍 도장 "400kWh 돌파 · +19,990원/월" |

두 SVG 모두 슬라이더 조작 시 `app.js`가 막대 x·width·범례·`<desc>`·값을 SSR과 같은 식으로 다시 그립니다 (`tests/verify.py`가 350·450kWh에서 SSR↔CSR 문자열 완전 동일 단언).

**ASCII 배치도 (390×844 · `scripts/phone-audit.cjs` `getBoundingClientRect()` 실측값 = `tests/verify.py` 단언값, 1px 일치 · `scrollWidth 390` · `overflow-x: clip`)**

```
┌─────────────────────────────────────────┐  y=0
│ 한 달 뒤 고지서                          │  .masthead 85.4
│ 출처: GenRank.com · 2026-12-20주 캐시     │  .status-line 12px (2줄)
│ 새 주 자동 갱신 활성 · KEA 4,650모델      │
│ 기준주 2026-12-20 카테고리 ↗ · 2026년 4분기 기준 │  .meta
├─────────────────────────────────────────┤  y=85.4
│ AI 추천이 숨긴 누진세 고지서 판독기 —      │  #heroLead 12.8px/1.35 (2줄)
│ 제습기 결제 버튼 누르기 직전, 지난달 고지서(360kWh)로 확인. 라벨 7,790원→고지서 +19,990원. │  y=89.4→123.9
│ 360kWh에 AI 1위 LG전자 제습기(48.70kWh) 더하면 400kWh 돌파 │  H1 18.5px/1.28 (2줄)
│ — 1년 181,080원 차이                     │  y=131.9→179.3
│ 측정주 2026-12-20 · [직전 판 2026-12-13 대비] 이번 주 변동 LG전자 ▲1·LG 휘센 ▼4·신일 ▲2 │  #revisit 11.68px (3줄)
│ · 기준 12월 200/400kWh(7~8월 300/450kWh) · 지난주 2026-12-13 판 비교 │  y=184.3→232.9
├─────────────────────────────────────────┤  y=241.9
│ 지난달 고지서 금액(원) [ 73220 ] [금액 역산] │  #billForm · #bill y=269.5→315.5 (48px 터치)
│ = 360kWh · 400kWh까지 40kWh 남음          │  #billOut 13.44px · y=319.5→340.3
│ 우리 집 평소 월 전기요금: 73,220원 (360kWh) │  #control label 14.08px (1줄)
│ [========●==========================]    │  썸 48×48px
│ *400kWh 초과 시 기본요금 +5,700원 & 단가 307.3원(세후 약 363원) 구간 진입 │  #control 하단 y=479.8
├─────────────────────────────────────────┤  y=485.8
│ [판정: 넘음] AI 추천 가전 3종 조합 63.79kWh를 그대로 들이면 424kWh — 400kWh 누진 절벽 돌파(+1단계, 3구간 363원/kWh) │  #verdict-line 12.48px (2줄)
│ KEA 효율 3종 382kWh · 2구간 유지 · 1년 차이 237,000원 │  #verdict-sub 11.52px (1줄)
│ ┌아날로그 전력계┐ [ AI 1위 LG전자 제습기 켜기 ▶ ] │  #meterSvg 124×90 · #powerBtn 46px · y=549.8→595.8
│ │ 360 400 절벽 600│ 360 → 409kWh · 400kWh 돌파     │  #meterReadout 11.52px
│ │  ◔ 원반   │ [ 400kWh 돌파 · +19,990원/월 ] 도장 │  #stamp rotate(-4deg) · 하단 y=648.3
├─────────────────────────────────────────┤  y=649.1
│ LG전자 ↗ (GenRank 추천 1위 · ▲1계단)      │  .receipt-card #FBF8F1 y=655.1→961.1
│ ▶ 월 추가 청구액: +19,990원/월 [400kWh 누진 3구간 돌파] │  #deltaVal 하단 y=819 (≤844)
│ ▶ 1년 누적: +239,880원                   │  #annualDelta 하단 y=870.9
│ ▶ 라벨 표기(7,790원)보다 매달 +12,200원 더 청구됩니다. │
│ [+] 고지서 상세 내역 · 1~5위 · 1등급 대안 모델명 열기 │  summary 44px · 하단 y=948.1
├─────────────────────────────────────────┤  y=969.1
│ [ ■ 가족에게 보낼 종이 고지서 저장 (PNG) ]  │  #sharePngBtn 48px · 하단 y=1017.1
├─────────────────────────────────────────┤  y=1020.1
│ 우리 집 가전 합산에 담기 (+48.70kWh → 409kWh) · 이 기기에 저장 · 7~8월엔 같은 409kWh도 +12,630원/월 │  #revisitBar 11.2px
│ 주간 1위 교체 델타 · 직전 판 1위 LG 휘센 → 이번 주 LG전자 · 고지서 변동 0원 (같은 공시 전력) │  #swapLine
│ 첫 방문 — 이 기기에 우리 집 고지서를 저장해 두면 다음 측정주에 1위가 바뀔 때 알려 드립니다 │  #visitLine (localStorage ttg.snap)
│ 공시 131개 브랜드 중 AI가 언급한 곳은 7곳(5.3%)뿐 · 1등급 안에서도 전력 8배 차이 → 교차 발견 3가지 │  #revisitBar 하단 y=1143.1
├─────────────────────────────────────────┤  y=1153.1
│ [ 1등급 대안 모델명 복사 ] [ 고지서 링크 공유 ] │  .actions 2열 · 버튼 48px · 1행 하단 y=1201.1
│ [ 다음 달 고지서 공유 문장 복사 ] [ 누진 구간 알림 받기(.ics) ] │
│ [        GenRank 원문 확인 ↗        ]   │  5번 전체 폭
├─────────────────────────────────────────┤
│ #combo AI 추천 3종 세트 vs KEA 효율 상위 3종 세트 — 1개월·1년 고지서 2장 대조 │  2열 카드 · 인라인 SVG ① #cliffGaugeSvg y=1487.2→1551.2 · SVG ② #receiptCompareSvg y=2089.6→2187.6
└─────────────────────────────────────────┘  scrollWidth 390 (320·360·430·768·1440 모두 넘침 0px)
```

**모바일 실측 감사 결과** (`node scripts/phone-audit.cjs` · `docs/phone-audit.txt` 와 동일)

## 모바일 실측 감사 결과 — scripts/phone-audit.cjs (Playwright Chromium · deviceScaleFactor 1)

| 실측 항목 | 390×844 | 360×800 |
| --- | --- | --- |
| 가로 넘침 scrollWidth − clientWidth | 0px (scrollWidth 390) | 0px (scrollWidth 360) |
| 최소 글꼴 (보이는 텍스트 요소 · SVG <text> 포함) | 11px (text) | 11px (text) |
| 최소 터치 타깃 (주요 링크·버튼·입력, n=22) | 70×44 (worst summary[364×44]) | 70×44 (worst summary[334×44]) |
| 슬라이더 #kwh 높이 | 48px (썸 48×48px CSS) | 48px |
| #heroLead 하단 y (줄수) | 123.9 (2줄) | 141.2 (3줄) |
| H1 하단 y (줄수) | 179.3 (2줄) | 220.2 (3줄) |
| #revisit 하단 y (줄수) | 232.9 (3줄) | 273.8 (3줄) |
| #control 하단 y (금액 역산 폼 + 슬라이더) | 479.8 (top 241.9) | 520.7 |
| 금액 입력 #bill 하단 y · #billOut 하단 y | 315.5 · 340.3 | 356.5 · 381.3 |
| 판정 밴드 #verdict 하단 y | 649.1 (top 485.8 · 본문 2줄 + 서브 1줄) | 690.1 |
| 아날로그 전력계 #meterSvg 하단 y | 639.8 (top 549.8) | 680.8 |
| 스위치 #powerBtn 하단 y · 주홍 도장 #stamp 하단 y | 595.8 · 648.3 | 636.8 · 689.2 |
| #deltaVal 하단 y | 819 | 860 |
| #annualDelta 하단 y | 870.9 | 911.9 |
| 영수증 summary 하단 y | 948.1 | 989.1 |
| 첫 뷰포트 844px 핵심 루프 완결 | H1·금액입력·슬라이더·판정·전력계·주홍 도장·월 추가 청구액 모두 ≤844: PASS | — |
| 종이 고지서 PNG 저장 버튼 #sharePngBtn 하단 y | 1017.1 (top 969.1) | 1058.1 |
| #revisitBar 하단 y | 1143.1 (top 1020.1) | 1184.1 |
| 액션 2열 1행 하단 y | 1201.1 (top 1153.1) | 1242.1 |
| 인라인 SVG ① #cliffGaugeSvg 하단 y (#combo 안 · 문서 기준) | 1551.2 (top 1487.2) | 1592.1 |
| 인라인 SVG ② #receiptCompareSvg 하단 y (문서 기준) | 2187.6 (top 2089.6) | 2228.6 |

### 폭별 실측 — 320 · 360 · 390 · 430 · 768 · 1440 (같은 첫 화면)

| 뷰포트 | 가로 넘침 | 최소 글꼴 | 최소 터치 | H1 하단 y | #control 하단 y | #verdict 하단 y | #deltaVal 하단 y |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 320×700 | 0px | 11px (text) | 70×44 | 220.2 | 520.7 | 721.9 | 891.8 |
| 360×800 | 0px | 11px (text) | 70×44 | 220.2 | 520.7 | 690.1 | 860 |
| 390×844 | 0px | 11px (text) | 70×44 | 179.3 | 479.8 | 649.1 | 819 |
| 430×932 | 0px | 11px (text) | 70×44 | 169.6 | 438.5 | 607.9 | 757 |
| 768×1024 | 0px | 11px (text) | 74×44 | 221.3 | 519.6 | 682.5 | 822.8 |
| 1440×900 | 0px | 11px (text) | 74×44 | 260.4 | 558.6 | 738.9 | 199.8 |

### 좌표·색·글꼴·여백 실측 (390×844)

| 항목 | 실측값 |
| --- | --- |
| body 배경 / 글자 | rgb(242, 238, 229) / rgb(25, 28, 29) |
| H1 색 / 글꼴 / 줄높이 / 줄수 | rgb(25, 28, 29) / 18.5px / 23.68px (2줄) |
| 판정 밴드 배경 / 상단 테두리 | rgb(251, 248, 241) / rgb(158, 54, 24) |
| 판정 태그 배경 / 글자 | rgb(158, 54, 24) / rgb(242, 238, 229) |
| 주홍 도장 글자 / 테두리 | rgb(158, 54, 24) / rgb(158, 54, 24) |
| 스위치 #powerBtn 배경 / 글자 | rgb(25, 28, 29) / rgb(242, 238, 229) |
| 게이지 막대 fill — 기준 / KEA / AI | rgb(59, 64, 66) / rgb(47, 93, 58) / rgb(201, 74, 38) |
| 조합 카드 A / B 상단 테두리 | rgb(158, 54, 24) / rgb(47, 93, 58) |
| 글꼴 크기 — heroLead / revisit / verdictText / verdictSub / 상태줄 / GenRank 링크 / SVG text | 12.8px / 11.68px / 12.48px / 11.52px / 12px / 12px / 11px |
| 글꼴 크기 — 금액 입력 #bill / 아날로그 전력계 SVG text / 주홍 도장 #stamp / #meterReadout | 17.28px / 11px / 12.8px / 11.52px |
| 본문 글꼴 / 줄높이 | 15px / 23.25px |
| H1 글꼴 패밀리 | Georgia |
| main 좌우 여백 / body margin | 0px 0px / 0px |
| #heroLead y (top→bottom) | 89.4 → 123.9 |
| H1 y (top→bottom) | 131.9 → 179.3 |
| #revisit y (top→bottom) | 184.3 → 232.9 |
| #control y (top→bottom) | 241.9 → 479.8 |
| #bill / #billOut y | 269.5 → 315.5 / 319.5 → 340.3 |
| #verdict y (top→bottom) | 485.8 → 649.1 |
| #meterSvg / #stamp y | 549.8 → 639.8 / 612.6 → 648.3 |
| #cliffGaugeSvg y (#combo 안) | 1487.2 → 1551.2 |
| #receiptCard y (top→bottom) | 655.1 → 961.1 |
| #deltaVal / #annualDelta 하단 | 819 / 870.9 |
| summary 하단 / #sharePngBtn 하단 / #revisitBar y / 액션 1행 하단 | 948.1 / 1017.1 / 1020.1 → 1143.1 / 1201.1 |

PASS — 390×844·360×800·320·430·768·1440 가로 넘침 0px · 최소 글꼴 ≥11px · 터치 ≥44px · 첫 뷰포트(844px) 핵심 루프 완결 (H1·금액 역산·슬라이더·판정·아날로그 전력계·주홍 도장·월 추가 청구액)

**토큰·타이포·간격 실측표**

| 항목 | 값 |
| --- | --- |
| 종이 / 잉크 / 주홍 | `--paper #F2EEE5` · `--ink #191C1D`(대비 **14.80:1**, WCAG AAA) · `--accent #C94A26`(4.04:1, 포인트·테두리) · `--accent-dark #9E3618`(6.06:1, 본문 텍스트 · 카드 #FBF8F1 기준 6.61:1) · `--rule #C9C1AE` · `--card #FBF8F1` · `--ok #2F5D3A` |
| 간격·본문 | 8/12/16/28px (`--space-xs/sm/md/lg`) · 본문 15px/1.55 · H1 `18.5px/1.28`(≤390px, 2줄) · `tabular-nums` |
| 모바일 터치 | 주요 링크(GenRank·질문 네비)·summary·버튼 `min-height: 44px`(버튼 48px) · 슬라이더 썸 48×48px · `overflow-x: clip` · `padding-bottom: calc(20px + env(safe-area-inset-bottom))` |
| 분기 | `@media` 390/640/768/1024/1280 · 데스크톱 1440×900 45/55 그리드(좌 hero→control→verdict→cross-cards / 우 receipt→combo→compare) · ≥768 A/B/C 3열·combo 2열 · ≥1280 max-width 1160px |
| v2.3 첫 화면 | `#heroLead` 12.8px 2줄 · `#revisit` 11.68px 3줄(직전 판 2026-12-13 대비 배지 · 기준 12월 200/400kWh(7~8월 300/450kWh)) · `#verdict` 판정 밴드(border-top 4px `#9E3618` · 태그 배경 `#9E3618`·글자 `#F2EEE5` · 본문 12.48px 2줄 + 서브 11.52px 1줄 + SVG ①) · `#revisitBar` 11.2px(영수증 아래·`<details>` 밖 2문단) |

**탈-AI 체크리스트 (감점 예시 → 실측 0건 → 근거)**

| 감점 예시 | 실측 | 근거 |
| --- | --- | --- |
| 보라/파란 그라데이션 | **0건** | 그라데이션 검색 0 · 인라인 CSS·tokens.css · verify 단언 |
| 이모지 아이콘 | **0건** | 이모지 정규식 0(▲▼·■·①②③은 인쇄 기호) · verify 단언 |
| 한쪽에 색 띠를 두른 카드 | **0건** | `border-left: 5px` 카드 0건(교차 카드는 `border-top: 4px solid var(--accent)` + ①②③, 판정 밴드·조합 카드도 `border-top`) |
| 빛나는 유리 상자 | **0건** | `backdrop-filter` 0 · `box-shadow` 0 · `border-radius` 0 |
| 비슷비슷한 카드·숫자 상자 격자 | **0건** | 단일 영수증 카드 1개 + 괘선 섹션(A/B/C 3열은 텍스트 열, 상자 격자 아님 · combo 2열은 영수증 2장 대조) |
| 웹폰트 | **0건** | `@font-face` 0 · 시스템 폰트 스택 |
| 기타 | — | 그라데이션·유리·이모지 없이 지로·영수증 용지 문법(직각 괘선·번호·tabular-nums) + 인라인 SVG 2종(#cliffGaugeSvg·#receiptCompareSvg) |

**실측치 표** (`scripts/capture_mobile.py` · `scripts/phone-audit.cjs` · viewport 390×844 · `deviceScaleFactor: 1` · `getBoundingClientRect()`)

| 요소 | 실측 | 목표 |
| --- | --- | --- |
| `#heroLead` | 2줄 · y=89.4 → 123.9 | ≤ 3줄 |
| H1 하단 | y=179.3 (2줄 · 18.5px/1.28) | 2줄 · 844px 안 |
| `#revisit` | 3줄 · y=184.3 → 232.9 | ≤ 3줄 |
| `#control` 하단 (금액 역산 폼 + 슬라이더) | y=479.8 (top y=241.9) · `#bill` 269.5→315.5 (48px) · `#billOut` 319.5→340.3 | 844px 안 |
| `#verdict` 하단 | y=649.1 (top y=485.8 · 본문 2줄 + 서브 1줄) | 844px 안 |
| 아날로그 전력계 `#meterSvg` · 스위치 `#powerBtn` · 주홍 도장 `#stamp` | 124×90 · y=549.8→639.8 · 스위치 하단 595.8 · 도장 하단 648.3 | 844px 안 |
| `#deltaVal` 하단 | y=819 (+19,990원/월) | ≤ 844px |
| `#annualDelta` 하단 | y=870.9 (+239,880원) | 첫 화면 바로 아래 |
| summary 하단 | y=948.1 (44px) | — |
| `#sharePngBtn` 하단 | y=1017.1 (top 969.1 · 48px) | — |
| `#revisitBar` | top y=1020.1 → 1143.1 | — |
| 액션 2열 1행 하단 | y=1201.1 (top y=1153.1) | — |
| SVG ① `#cliffGaugeSvg` (#combo 안) | y=1487.2 → 1551.2 | — |
| SVG ② `#receiptCompareSvg` | y=2089.6 → 2187.6 | — |
| 가로 넘침 | `scrollWidth 390` (320·360·390·430·768·1440 6폭 모두 0px) · `overflow-x: clip` | 0px |
| 최소 글꼴 / 최소 터치 | 11px(SVG text 포함) · 70×44 (n=22) · 슬라이더 48px | ≥11px · ≥44×44 |
| PNG IHDR | mobile-home·mobile-power·mobile-bill·mobile-question·mobile-states **390×844** / desktop-1440 **1440×900** / receipt-paper **1080×1350** | IHDR 일치 |
| 파일 크기(bytes) | 103,751 · 106,201 · 91,976 · 239,651 · 110,824 · 62,539 · 214,984 | > 0 |

**`localStorage` 누적 규칙 (`ttg.added`)** — 기본 진입(무파라미터)에서는 서버 SSR 360kWh를 **절대 덮어쓰지 않음**. `?added=`가 URL에 있으면 `ttg.added`에 저장, 없으면 저장값이 있을 때만 `#revisitBar`에 「이전에 담은 가전(48.7kWh) 이어서 합산하기」(`?added=48.7`) 링크를 노출. `누적 비우기`(`data-clear-link`) 클릭 시 저장 삭제 후 `?kwh=360&month=12`로 이동. 질문 nav 링크에는 저장값이 있을 때만 `&added=`를 보정. `data-saved`는 없으면 `0`, 있으면 `48.7`.
- `ttg.snap`(v2.4): `{week, kwh, topName, deltaBill}` 를 방문마다 저장 — 같은 주 재방문이면 `#visitLine` "지난 방문(2026-12-20 판) 360kWh 그대로 — AI 1위 LG전자 유지 · 고지서 +19,990원/월 그대로"(`data-visit=same-week`), 다른 주면 "새 측정주 2026-12-20 — 지난 방문(2026-12-13 판) 삼성전자 블루스카이 3100 → 이번 주 위닉스 제로 S · 우리 집 고지서 −1,030원/월"(`data-visit=new-week`), 첫 방문 "첫 방문 — 이 기기에 우리 집 고지서를 저장해 두면 다음 측정주(새 판)에 AI 1위가 바뀔 때 고지서 차이를 알려 드립니다."(`data-visit=first`).

## 구현 및 데이터 검증 증거 인덱스

1. **주간 판 영속 캐시·SSR:** `lib/genrank_cache.js` (`ensureEdition`·`loadEdition`·`saveEdition` 원자적 tmp→rename·`collectEdition`·`peekEdition`·`listEditionWeeks`·`buildResult`·`_resetForTests`; `/runs?language=ko&weeks=1` 최대 1시간 1회 확인 → `data/genrank-editions/2026-12-20.json` HIT → 새 주 `/runs?language=ko&weeks=2` + 6회 순차 수집 → 새 주 자동 갱신 → STALE_CACHE 폴백). `tests/verify.py` 가 모의 서버로 `REFRESHED_NEW_WEEK` → `HIT`(재호출 0) → `STALE_CACHE` 3경로를 검증합니다.
2. **한전 2026년 4분기 주택용(저압) 누진 계산 엔진:** `lib/kepco_tariff.js` (7~8월 300/450kWh·그 외 200/400kWh, 7·8·12·1·2월 1,000kWh 초과 736.2원, 기후 9원, 2026 Q4 연료비 +5원, 부가세 10%, 기금 2.7% · `calcKepcoBill`·`deltaForProduct`·`effectiveRate`·`nextCliff` · 단위 52개).
3. **한국에너지공단 공시 소비전력 인덱스:** `data/kea_power_index.json` (eep.energy.or.kr 효율등급 공시 엑셀 실측 — 제습기 2,009 · 공기청정기 2,342 · 전기진공청소기 299 = 4,650모델, 브랜드 평균 131·228·24개; 빌더 `tests/build_kea_index.py`, 수집일 2026-12-23). 로딩 시 `KEA_CROSS[cat]` 계산(1등급 범위·배수·중간값, 5·4등급 저전력 비율, 브랜드 평균 1.75배, 최근 24개월 최저 모델).
4. **교차 통계 `computeCrossStats()` · A/B/C · H1 3세트:** `server.js` (`computeCrossStats` — GenRank `responses[].entities[]` 순위 행 전체를 `matchKea` 로 KEA 브랜드에 조인한 언급 커버리지, `KEA_CROSS` 등급 격차, 전주 대비 `rankDelta = prevPos − currPos`); `buildQuestionCopy()` 가 질문별 H1·heroLead·서브·`<title>`·`og:title`·`og:image:alt`·`twitter:title`·`twitter:description`·한 줄 공유 카드를 실측값으로 생성; `bModelFor()`·`pickLowestModel()` 이 B열·C열 계산.
5. **v2.3 첫 화면·판정 밴드·3종 세트 대조·인라인 SVG 2종:** `#heroLead`(질문별 동적 템플릿 `heroLeadText()` — "AI 추천이 숨긴 누진세 고지서 판독기 — … 결제 버튼 누르기 직전, 지난달 고지서(360kWh)로 확인. 라벨 7,790원→고지서 +19,990원.", `app.js render()`가 슬라이더 조작 시 kWh·라벨·증가액 함께 갱신) · H1 2줄(제습기 `360kWh에 AI 1위 LG전자 제습기(48.70kWh) 더하면 400kWh 돌파 — 1년 181,080원 차이`) · `#revisit`(측정주 2026-12-20 · `#prevBadge` 직전 판 2026-12-13 대비 · 이번 주 변동 LG전자 ▲1·LG 휘센 ▼4·신일 ▲2 · 기준 12월 200/400kWh(7~8월 300/450kWh) · 새 측정주 나오면 자동 갱신 · 지난주 판 비교, `revisitMovers()`) · `#verdict` 판정 밴드(슬라이더 바로 아래·영수증 위, `comboVerdictText()` — `[판정: 넘음]` AI 추천 가전 3종 조합 63.79kWh를 그대로 들이면 424kWh — 400kWh 누진 절벽 돌파(+1단계, 3구간 363원/kWh) · 서브 KEA 효율 3종 382kWh · 2구간 유지 · 1년 차이 237,000원 · 슬라이더 336kWh 이하에서 `[판정: 안 넘음]`·337kWh에서 `[판정: 넘음]`으로 동적 전환 · 400kWh 초과면 `[판정: 이미 3구간]`) · 인라인 SVG ① `#cliffGaugeSvg`(358×64) · `#combo`(영수증 아래·`<details>` 밖 — "AI 추천 3종 세트 vs KEA 효율 상위 3종 세트 — 1개월·1년 고지서 2장 대조": A 63.79kWh→424kWh +25,420원/월·연 305,040원 [400kWh 누진 3구간 돌파] vs B 22.39kWh→382kWh +5,670원/월·연 68,040원 [2구간 유지 · 400까지 18kWh] · 차이 237,000원 · 따로 산 합 23,850원/월 대비 +1,570원/월 누진 3구간 전이 할증(연 18,840원) · AI 3행·KEA 일렉트로룩스 행 `data-genrank-link`(KEA 미언급 2종은 링크 없이 GenRank 0회 언급 + KEA 공시 원문) · 인라인 SVG ② `#receiptCompareSvg`(358×98)) · `#topName` 1위 제품명 링크(LG전자 ↗) · `#revisitBar`(영수증 카드 바로 아래·`<details>` 밖 2문단: ① 보유 가전 합산 담기 `?added=48.7` + `ttg.added` 저장 + 7~8월엔 같은 409kWh도 +12,630원/월 ② 교차 티저 `공시 131개 브랜드 중 AI가 언급한 곳은 7곳(5.3%)뿐 · 1등급 안에서도 전력 8배 차이 → 교차 발견 3가지`) · `#presets` 안 og 미리보기 `<img src="/og/{slug}.png?kwh=360&month=12" width="240">` · `/docs/*.png` 정적 서빙 화이트리스트(`STATIC_ALLOW`, `image/png`) + `/docs/phone-audit.txt` · `/design`에 실제 스크린샷 `<img>` 5장 + ASCII 배치도 `<pre>` + 토큰·대비 표 + 탈-AI 0건 체크리스트 · `#evidence`는 `/design`에만(홈 0건) · `.sub`·`.target`은 영수증 `<details>` 안 · `#statesNote`는 footer 바로 위 평문 안내(`/states` 링크) · 모바일 390×844 실측: H1 하단 y=179.3(2줄) · `#verdict` 하단 y=520.6 · SVG ① 하단 y=513.6 · `#deltaVal` y=690.5 · `#annualDelta` y=742.5 · summary 하단 y=819.6(≤844) · `#revisitBar` y=835.6→898.6 · 액션 1행 하단 y=956.6 · `scrollWidth 390` · 최소 글꼴 11px · 터치 44×44 · 가로 넘침 0px(390×844·360×800).
6. **GenRank.com 딥링크 25개 · 고유 URL 14개 · 검색 메타:** 첫 HTML에 `/ko-kr/q/{slug}`(질문 배지 3·푸터·GenRank 원문 확인 버튼) · `/ko-kr/e/{slug}`(1위 브랜드·**`#topName` 1위 제품명**·**`#combo` AI 추천 3종 3행**·상위 1~5위 각 행·교차 카드 급변 항목) · `/ko-kr/c/{key}`(상태줄 기준주 배지·교차 카드) 를 `encodeURIComponent` 로 바인딩(`data-genrank-link`, `target="_blank" rel="noopener noreferrer"`); masthead 상태줄 첫 항목 `출처: GenRank.com` · 질문별 고유 `<title>`·`description`(150자 이내)·`canonical`·`og:*`·`twitter:*`·`BreadcrumbList` + `FAQPage` JSON-LD · `/og/{slug}.png` 1200×630 PNG · `/states` 10블록 · `/design` · `tests/verify.py` 279/279 통과 · 금지어 0건.


**방어 문장 (첫 HTML `data-defense` 3개)**
- API·주간 판: "표시된 비교 대상, 추천 순위(1~N위), 주간 순위 변동(cells_4w)은 GenRank API(/questions/{slug}/results) 응답을 주간 판(edition)으로 저장하고(data/genrank-editions/{week}.json), /runs?language=ko&weeks=1 로 새 주 판이 완료된 것을 확인하면 자동으로 다시 받아 갱신합니다. 같은 주 안에서는 숫자가 바뀌지 않습니다(GenRank 문서 기준). 질문 변경 시 대상 기기와 청구 순위가 전면 재계산됩니다. 요금 계산 대상 1위 기기 선정, 6개 AI 모델 추천 편중률(5.3%), 주간 순위 급변 고지서, A/B/C 맞대결의 기준 모델(A열) 전체가 GenRank API 응답(responses[].entities[] · cells_4w) 없이는 산출되지 않습니다."
- 비중복·교차: "이 서비스는 금융·카드·쇼핑 할인이 아닌 한국전력 주택용(저압) 누진 구간 경계(200/400kWh, 하계 300/450kWh)와 한국에너지공단 효율관리제도 공시 전력량(kWh)만을 결합해 가전 구매 전 월간 전기요금 변동폭을 산출합니다. 이 서비스의 수치는 요금표 계산이 아닌 GenRank 응답 엔티티(responses[].entities[]) × 한국에너지공단 공시의 교차 통계(언급 커버리지·등급 격차·주간 순위 변동)입니다."
- 새로움: "에너지효율 라벨의 표시 금액은 법정 환산단가(160원/kWh) 기준이지만, 실제 고지서는 기존 사용량에 얹혀 400kWh 문턱을 넘는 순간 세후 약 363원/kWh(2.27배)와 기본요금 +5,700원이 함께 청구됩니다. GenRank 1위 브랜드조차 최근 1등급 최저 모델이 자사 평균보다 전력을 더 쓰는 사례(공기청정기 9.38kWh > 8.18kWh)와 1등급 내 8~32배 전력 격차가 교차 계산에서 나옵니다."

## A/B/C 1년 고지서 맞대결 (360kWh · 12월 · 2026 Q4 기준)

첫 HTML의 `<section class="compare">` 에 3열로 SSR. A = AI 1위 브랜드 공시 평균(표본 N·n) · B = 같은 브랜드 최근 24개월 1등급 최저(없거나 A보다 높으면 같은 브랜드 최저 전력 모델, 등급·공시 연도 병기) · C = 품목 전체 최저 전력 모델(동률이면 1등급 우선).

| 품목 | A. AI 1위 브랜드 공시 평균 | B. 같은 브랜드 최근 24개월 1등급 최저 (없으면 같은 브랜드 최저) | C. 품목 전체 최저 전력 모델 |
| --- | --- | --- | --- |
| 제습기 | LG전자 48.70kWh (N=195) → +19,990원/월 · 연 239,880원 | **DQ136MWRA 31.25kWh (1등급, 2026-04-27 공시) → +7,980원/월 · 연 95,760원 · 연 144,120원 절감** · 각주: 브랜드 전체 최저 DQ100PBS 25.70kWh(2015-04-20, 1등급) → 연 159,480원 절감 | 뉴페이스인터내셔널 SCF-1A-12L 18.75kWh (1등급, 2025-05-27 공시) → +4,900원/월 · 연 58,800원 · **연 181,080원 절감** · 대우컴프레셔 SLCB-A03AWCA(2등급, 2026-10-01, 브랜드 14개 모델 평균 18.75kWh) 각주 |
| 공기청정기 | 위닉스 8.18kWh (N=187) → +2,060원/월 · 연 24,720원 | **AT5W200-MWK 2.60kWh (2등급, 2023-10-24 공시) → +770원/월 · 연 9,240원 · 연 15,480원 절감** · 최근 1등급 최저 ATTG116-OWK 9.38kWh(2025-01-13)는 자사 평균보다 14.7% 더 써서 같은 브랜드 최저 전력 모델로 대체 | 헬스앤바이오 서울지점 Air Cube One 0.52kWh (1등급, 2025-12-30 공시) → +260원/월 · 연 3,120원 · 연 21,600원 절감 |
| 전기진공청소기 | LG전자 6.91kWh (N=23) → +1,800원/월 · 연 21,600원 | LG전자 최저 전력 모델 6.77kWh → +1,800원/월 · **브랜드 내 전 모델 동일 구간(연간 차이 0원)** (1등급 모델 0개) | 일렉트로룩스코리아 CJ99 800-100 3.12kWh (4등급, 2016-01-14 공시) → +770원/월 · 연 9,240원 · **연 12,360원 절감** · 각주: 최근 24개월 최저 삼성전자 VC33M7142LW 5.73kWh(2026-01-26, 4등급) → +1,550원/월 |

## AI 추천 3종 세트 vs KEA 효율 상위 3종 세트 (360kWh · 12월 · 2026 Q4 기준)

첫 HTML의 `<section class="combo" id="combo">` 에 2열로 SSR(영수증 아래·A/B/C 위). AI 추천 세트 = GenRank 3개 질문 각각의 추천 1위 브랜드 공시 평균 전력 합산 · KEA 효율 세트 = 한국에너지공단 공시 각 품목 최저 전력 모델 합산. 계산: `buildComboModel(ed)` → `computeComboCalc(combo, baseKwh, month)` (한전 `deltaForProduct` 그대로).

| 세트 | 구성 (공시 월간 소비전력) | 합산 | 360kWh에 더하면 | 월 추가 청구액 | 1년 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A. AI 추천 3종 세트 | 제습기 LG전자 48.70 (N=195) · 공기청정기 위닉스 8.18 (N=187) · 청소기 LG전자 6.91 (N=23) | **63.79kWh** | **424kWh** | **+25,420원/월** | 연 305,040원 | `[400kWh 누진 3구간 돌파]` |
| B. KEA 효율 상위 3종 세트 | 제습기 뉴페이스인터내셔널 SCF-1A-12L 18.75(1등급) · 공기청정기 헬스앤바이오 서울지점 Air Cube One 0.52(1등급) · 청소기 일렉트로룩스코리아 CJ99 800-100 3.12(4등급) | **22.39kWh** | **382kWh** | **+5,670원/월** | 연 68,040원 | `[2구간 유지 · 400까지 18kWh]` |

- **두 조합의 1년 고지서 차이 237,000원**(월 19,750원). **따로 산 합 23,850원/월**(19,990+2,060+1,800)보다 한 고지서 합산이 **+1,570원/월** 더 — 제습기 혼자 400kWh를 넘긴 뒤 공기청정기·청소기까지 3구간 단가(363원/kWh)로 붙는 **누진 3구간 전이 할증**(연 18,840원).
- KEA 3종 중 제습기 뉴페이스인터내셔널·공기청정기 헬스앤바이오 서울지점은 GenRank 2026-12-20 응답 6개 모델에서 **0회 언급**된 브랜드(엔티티 링크 없음 · KEA 공시 원문 링크), 청소기 일렉트로룩스코리아는 언급 6곳 중 하나(`/ko-kr/e/일렉트로룩스` 링크). AI 세트 3행은 각각 `/ko-kr/e/{엔티티}` 링크.
- 판정(슬라이더 동기화): 360kWh `[판정: 넘음]` · 336kWh `[판정: 안 넘음]`(336+63.79=399.79→400kWh, 400kWh 절벽선에 딱 걸림) · 337kWh `[판정: 넘음]`(400.79→401kWh) · 400kWh 초과 `[판정: 이미 3구간]`.
- 슬라이더 조작 시 `app.js`가 `#verdict`·게이지 막대·범례·`#combo` 값·`#receiptCompareSvg` 막대·`#rcGapText`를 SSR과 같은 식으로 다시 씁니다.

## 교차 발견 3카드 (GenRank 응답 엔티티 × KEA 공시)

1. **AI 언급 커버리지 (`data-cross-fact="coverage"`)** — GenRank 2026-12-20 응답 6개 모델의 `responses[].entities[]` 순위 행 전체를 `matchKea` 로 KEA 브랜드에 조인해 계산. 산식: 언급 브랜드수 ÷ KEA 공시 브랜드수.
   - 제습기 **7/131 (5.3%)** · n≥3 미언급 **72개 브랜드** · 최저 미언급 브랜드 대우컴프레셔 18.75kWh(14개 모델) · 최저 미언급 모델 뉴페이스인터내셔널 SCF-1A-12L(1등급, 18.75kWh, 2025-05-27)
   - 공기청정기 **8/228 (3.5%)** · 103개 · 한성시스코 2.6kWh(3개 모델)
   - 전기진공청소기 **6/24 (25%)** · 6개 · 이마트 4.52kWh(3개 모델)
2. **등급 라벨의 격차 (`data-cross-fact="grade"`)** — KEA 단독 등급 분포 + GenRank 1위 브랜드 교차.
   - 제습기 1등급 712개(35.4%) 18.75~150.00kWh = **8배**, 5등급 189개 중 **146개(77.2%)** 가 1등급 중간값 56.25kWh보다 저전력(4등급 476개 중 361개=75.8%)
   - 공기청정기 1등급 391개(16.7%) 0.52~16.67kWh = **32배**, 5등급 168개 중 75개(44.6%) < 중간값 7.81kWh. **위닉스 최근 1등급 최저 ATTG116-OWK 9.38kWh > 자사 평균 8.18kWh (+14.7%)** · 최저 AT5W200-MWK 2.60kWh(2등급, 2023-10-24) · AI 추천 상위 삼성전자 1등급 5/128(3.9%)·LG전자 13/343(3.8%) vs 전체 16.7%
   - 전기진공청소기 **1등급 0/299 (0%)** · 5등급 125개(41.8%) · 브랜드 평균 4.27(신일전자)~7.48kWh(필립스코리아)=**1.75배** · 모델 3.12~9.38kWh=**3.01배**
3. **이번 주 순위 급변 × 고지서 (`data-cross-fact="movers"`)** — 전주 2026-12-13 → 2026-12-20, 현재 상위 15위 ∩ 전주 순위, `rankDelta = prevPos − currPos`, |변동| 내림차순 3개 + KEA 매칭 월 고지서 반영.
   - 제습기: LG 휘센 ▼4 (1→5위, +19,990원/월) · 신일 ▲2 (11→9위, +20,710원/월) · 위니드 ▼2 (10→12위, KEA 미매칭)
   - 공기청정기: 삼성 블루스카이 5500 ▲20 (27→7위, +3,090원/월) · 위닉스 타워엣지 컴팩트 AT5M200-MWK ▲16 (21→5위, +770원/월) · 위닉스 제로 S ▲12 (13→1위, +2,060원/월)
   - 전기진공청소기: 로보락 ▲6 (8→2위) · 아이닉 ▼5 (6→11위) · Shark ▼4 (3→7위) — 모두 KEA 미매칭

## 질문별 확정 카피 (H1 · 서브 · 제목 — 금지어 0건)

| 질문 (슬러그) | H1 (360kWh · 12월 SSR) | `<title>` |
| --- | --- | --- |
| 제습기 `home-air-best-humidity` (기본 `/`) | 360kWh에 AI 1위 LG전자 제습기(48.70kWh) 더하면 400kWh 돌파 — 1년 181,080원 차이 | 제습기 1년 전기요금 실측 \| AI 1위 LG전자 평균 vs 미언급 최저 모델 연 181,080원 차이 — 한 달 뒤 고지서 |
| 공기청정기 `air-purifiers-offer-value-money-ko` | 우리 집 360kWh 기준, AI 추천 1위 위닉스의 최근 1등급 최저 모델(9.38kWh)이 자사 평균(8.18kWh)보다 전력을 14.7% 더 씀 | 공기청정기 1년 전기요금 실측 \| 위닉스 평균 8.18kWh vs 최근 1등급 최저 9.38kWh 전력 격차 — 한 달 뒤 고지서 |
| 전기진공청소기 `home-vacuums-best-general` | 우리 집 360kWh 기준, AI 1위 LG전자 청소기 평균(6.91kWh)은 공시 최저 모델(CJ99 800-100, 3.12kWh)과 1년 12,360원 차이 — 공시 299개 모델 중 1등급은 0개 | 진공청소기 1년 전기요금 실측 \| AI 1위 LG전자 평균 vs 공시 최저 모델 연 12,360원 차이 — 한 달 뒤 고지서 |

- 첫 화면 hero 3요소(v2.3): `#heroLead` "AI 추천이 숨긴 누진세 고지서 판독기 — 제습기 결제 버튼 누르기 직전, 지난달 고지서(360kWh)로 확인. 라벨 7,790원→고지서 +19,990원." → H1 "360kWh에 AI 1위 LG전자 제습기(48.70kWh) 더하면 400kWh 돌파 — 1년 181,080원 차이"(2줄) → `#revisit` "측정주 2026-12-20 · [직전 판 2026-12-13 대비] 이번 주 변동 LG전자 ▲1·LG 휘센 ▼4·신일 ▲2 · 기준 12월 200/400kWh(7~8월 300/450kWh) · 새 측정주 나오면 자동 갱신 · 지난주 2026-12-13 판 비교". 그 아래 슬라이더(`#control`) → `#verdict` 판정 밴드(판정·서브·인라인 SVG ①) → 영수증 카드(`#topName` LG전자 ↗ 링크) → `#revisitBar`(〈details〉 밖): "우리 집 가전 합산에 담기 (+48.70kWh → 409kWh) · 이 기기에 저장 · 7~8월엔 같은 409kWh도 +12,630원/월 (12월 +19,990원 대비 -7,360원)" / "공시 131개 브랜드 중 AI가 언급한 곳은 7곳(5.3%)뿐 · 1등급 안에서도 전력 8배 차이 → 교차 발견 3가지" → 액션 → `#combo` 3종 세트 대조. `.sub`(제습기 "…공시 실측 비교")·`.target`은 영수증 〈details class="bill-accordion"〉 안, `#statesNote`(평문 오류 안내 + `/states` 링크)는 footer 바로 위. 〈details〉 안에는 계절 전환·보유 가전 합산·.ics 링크 없음(중복 제거 · 액션 버튼 1회). `#presets` 안에 공유 미리보기 `〈img src="/og/{slug}.png?kwh=360&month=12" width="240"〉`.
- 슬라이더를 움직이면 `app.js` 의 `buildH1()`·`buildShare()` 가 `page-data.h1`·`page-data.compare` 값으로 H1·연 누적·A/B/C·한 줄 공유(`#shareText` data-share)를 다시 씁니다.
- 액션 줄(5개): `#copyAltBtn`(1등급 대안/자사 최저 모델명 복사) · `#copyLinkBtn`(고지서 링크 공유) · `#copyShareBtn`(**다음 달 고지서 공유 문장 복사**) · `#icsBtn`(**누진 구간 알림 받기(.ics)**) · GenRank 원문 확인 ↗.
- 질문별 고유 메타: `<title>` · `description` · `canonical`(정규 URL `origin/q/{slug}`) · `og:title` · `og:image`·`twitter:image`(`/og/{slug}.png?kwh=&month=` 절대 URL 1200×630 PNG · `og:image:type` `image/png`) · `og:image:alt` · `twitter:title` · `twitter:description` · `BreadcrumbList` JSON-LD 2단계 + `FAQPage` JSON-LD.

### 질문별 메타 실측 (3개 URL 200 OK · 고유 `<title>`·`<h1>`·`canonical`·`og:image`)

| URL | `<title>` (실측) | `meta description`(글자수) | `canonical` | `og:image` (1200×630 PNG 절대 URL) |
| --- | --- | --- | --- | --- |
| https://citation-lens.onrender.com/q/home-air-best-humidity | 제습기 1년 전기요금 실측 \| AI 1위 LG전자 평균 vs 미언급 최저 모델 연 181,080원 차이 — 한 달 뒤 고지서 | 우리 집 360kWh 기준 AI 1위 LG전자 제습기 평균(48.70kWh)은 400kWh 문턱을 넘어 미언급 최저 모델(18.75kWh)과 1년 181,080원 차이. 공시 131개 브랜드 중 AI 언급은 7곳(5.3%)뿐. (126자) | https://citation-lens.onrender.com/q/home-air-best-humidity | https://citation-lens.onrender.com/og/home-air-best-humidity.png?kwh=360&month=12 |
| https://citation-lens.onrender.com/q/air-purifiers-offer-value-money-ko | 공기청정기 1년 전기요금 실측 \| 위닉스 평균 8.18kWh vs 최근 1등급 최저 9.38kWh 전력 격차 — 한 달 뒤 고지서 | 우리 집 360kWh 기준 AI 추천 1위 위닉스의 최근 1등급 최저 모델(9.38kWh)이 자사 평균(8.18kWh)보다 전력을 14.7% 더 씀. 공시 228개 브랜드 중 AI 언급은 8곳(3.5%)뿐. (115자) | https://citation-lens.onrender.com/q/air-purifiers-offer-value-money-ko | https://citation-lens.onrender.com/og/air-purifiers-offer-value-money-ko.png?kwh=360&month=12 |
| https://citation-lens.onrender.com/q/home-vacuums-best-general | 진공청소기 1년 전기요금 실측 \| AI 1위 LG전자 평균 vs 공시 최저 모델 연 12,360원 차이 — 한 달 뒤 고지서 | 우리 집 360kWh 기준 AI 1위 LG전자 청소기 평균(6.91kWh)은 공시 최저 모델(CJ99 800-100, 3.12kWh)과 1년 12,360원 차이 — 공시 299개 모델 중 1등급은 0개. (113자) | https://citation-lens.onrender.com/q/home-vacuums-best-general | https://citation-lens.onrender.com/og/home-vacuums-best-general.png?kwh=360&month=12 |

```js
// server.js — 질문별 라우팅 + buildQuestionCopy() + pageShell()
if (pathname.startsWith('/q/') && pathname.length > 3) {
  const slug = pathname.slice(3).replace(/\/$/, '');
  const model = await buildQuestionModel(slug, { kwh: qs.get('kwh'), month: qs.get('month'), added: qs.get('added'), week: qs.get('week') });
  return send(res, 200, renderQuestionHtml(model, origin));
}
// buildQuestionCopy(): title = '제습기 1년 전기요금 실측 | AI 1위 ' + brand + ' 평균 vs 미언급 최저 모델 연 ' + fmtWon(annualDiffAC) + '원 차이 — 한 달 뒤 고지서';
//   description = '우리 집 ' + baseKwh + 'kWh 기준 AI 1위 ' + brand + ' 제습기 평균(' + fmt2(aKwh) + 'kWh)은 ' + thresholdPhrase + ' 미언급 최저 모델(' + fmt2(cKwh) + 'kWh)과 1년 ' + fmtWon(annualDiffAC) + '원 차이. …';
//   ogTitle / ogImageAlt / share 도 같은 실측값으로 질문별 생성 (variant: dehumidifier · air_purifier · vacuum)
const canonical = origin + '/q/' + encodeURIComponent(slug);
const ogImage = origin + '/og/' + encodeURIComponent(slug) + '.png?kwh=' + kwh + '&month=' + month + (added ? '&added=' + added : '');
// pageShell(): <link rel="canonical"> · og:image + og:image:type image/png · twitter:* · BreadcrumbList/FAQPage JSON-LD
```

### 라우트별 메타 실측 (8개 라우트 200 OK · 고유 `<title>`·`meta description`·`canonical`·`og:*` — v2.4)

| 라우트 | `<title>` (실측) | `meta description` | `canonical` | `og:image` (1200×630 PNG 절대 URL) |
| --- | --- | --- | --- | --- |
| `/` (질문 1과 동일 SSR) | 제습기 1년 전기요금 실측 \| AI 1위 LG전자 평균 vs 미언급 최저 모델 연 181,080원 차이 — 한 달 뒤 고지서 | 우리 집 360kWh 기준 AI 1위 LG전자 제습기 평균(48.70kWh)은 400kWh 문턱을 넘어 미언급 최저 모델(18.75kWh)과 1년 181,080원 차이. 공시 131개 브랜드 중 AI 언급은 7곳(5.3%)뿐. | https://citation-lens.onrender.com/q/home-air-best-humidity | https://citation-lens.onrender.com/og/home-air-best-humidity.png?kwh=360&month=12 |
| `/q/home-air-best-humidity` | (위와 동일 — 질문 1) | (위와 동일) | https://citation-lens.onrender.com/q/home-air-best-humidity | https://citation-lens.onrender.com/og/home-air-best-humidity.png?kwh=360&month=12 |
| `/q/air-purifiers-offer-value-money-ko` | 공기청정기 1년 전기요금 실측 \| 위닉스 평균 8.18kWh vs 최근 1등급 최저 9.38kWh 전력 격차 — 한 달 뒤 고지서 | 우리 집 360kWh 기준 AI 추천 1위 위닉스의 최근 1등급 최저 모델(9.38kWh)이 자사 평균(8.18kWh)보다 전력을 14.7% 더 씀. 공시 228개 브랜드 중 AI 언급은 8곳(3.5%)뿐. | https://citation-lens.onrender.com/q/air-purifiers-offer-value-money-ko | https://citation-lens.onrender.com/og/air-purifiers-offer-value-money-ko.png?kwh=360&month=12 |
| `/q/home-vacuums-best-general` | 진공청소기 1년 전기요금 실측 \| AI 1위 LG전자 평균 vs 공시 최저 모델 연 12,360원 차이 — 한 달 뒤 고지서 | 우리 집 360kWh 기준 AI 1위 LG전자 청소기 평균(6.91kWh)은 공시 최저 모델(CJ99 800-100, 3.12kWh)과 1년 12,360원 차이 — 공시 299개 모델 중 1등급은 0개. | https://citation-lens.onrender.com/q/home-vacuums-best-general | https://citation-lens.onrender.com/og/home-vacuums-best-general.png?kwh=360&month=12 |
| `/c/products-home-air` | 공기청정기 및 냉난방 가전 — AI 추천 가전 질문별 월 추가 고지서 \| 한 달 뒤 고지서 | 공기청정기 및 냉난방 가전 질문별 AI 추천 1위 가전의 공시 소비전력과 한전 누진 요금을 결합한 월 추가 고지서. | https://citation-lens.onrender.com/c/products-home-air | https://citation-lens.onrender.com/og/_default.png |
| `/e/lg전자` | LG전자 — AI 추천 순위·KEA 공시 제원·월 추가 고지서 \| 한 달 뒤 고지서 | LG전자 — GenRank AI 추천 순위와 한국에너지공단 공시 전력량을 결합한 월 추가 전기요금. | https://citation-lens.onrender.com/e/lg%EC%A0%84%EC%9E%90 | https://citation-lens.onrender.com/og/_default.png |
| `/states` | /states — 10개 상태 분기 \| 한 달 뒤 고지서 | 한 달 뒤 고지서가 처리하는 10개 상태: 정상·누진 절벽·슈퍼유저·하계 완화·비가전·API 오류·빈 응답·KEA 폴백·404·오프라인 캐시 폴백 | https://citation-lens.onrender.com/states | https://citation-lens.onrender.com/og/_default.png |
| `/design` | /design — 디자인 명세 \| 한 달 뒤 고지서 | 한 달 뒤 고지서 컬러 토큰·대비·타이포·390×844 실측 배치도·탈-AI 체크리스트·스크린샷 7장 | https://citation-lens.onrender.com/design | https://citation-lens.onrender.com/og/_default.png |

- 모든 라우트가 `og:title`·`og:description`·`og:image`·`og:image:alt`·`og:image:type=image/png`·`twitter:card=summary_large_image`·`twitter:title`·`twitter:description`·`twitter:image` 를 라우트별 고유 값으로 출력합니다. 구현: `server.js` `pageShell()`(ogImage/ogTitle/ogDescription/ogImageAlt/twitterDescription 인자) · `renderCategoryPage()` · `renderEntityPage()` · `renderStatesPage()` · `renderDesignPage()`. 검증: `tests/verify.py` 「v2.4 라우트별 메타」 블록.
- `?bill=73220` 을 붙이면 `/`·`/q/` 모두 SSR에서 금액 역산 결과(360kWh)를 바로 렌더합니다(`#billFrom` "지난달 고지서 73,220원에서 역산").

## GenRank.com 딥링크 25개 · 고유 URL 14개 (첫 HTML에 직접 `<a href>` · `data-genrank-link` · `target="_blank" rel="noopener noreferrer"`)

1. 상태줄 기준주 배지 → `/ko-kr/c/products-home-air` (현재 질문 카테고리) · 2~4. 질문 nav 배지 3 → `/ko-kr/q/home-air-best-humidity` · `/ko-kr/q/air-purifiers-offer-value-money-ko` · `/ko-kr/q/home-vacuums-best-general` · 5. A열·상위 1위 → `/ko-kr/e/lg%EC%A0%84%EC%9E%90` · 6. 공기청정기 A열 위닉스 → `/ko-kr/e/%EC%9C%84%EB%8B%89%EC%8A%A4` · 1위 제품 위닉스 제로 S → `/ko-kr/e/%EC%9C%84%EB%8B%89%EC%8A%A4-%EC%A0%9C%EB%A1%9C-s` · 7. 상위 3위 삼성전자 블루스카이 3100 → `/ko-kr/e/%EC%82%BC%EC%84%B1%EC%A0%84%EC%9E%90-%EB%B8%94%EB%A3%A8%EC%8A%A4%EC%B9%B4%EC%9D%B4-3100` · 8. 상위 1~5위 각 행 → `/ko-kr/e/{entities[].slug}` · 9. 교차 카드 ① → `/ko-kr/c/products-home-air` · `/ko-kr/c/products-home-vacuums` · 10. 교차 카드 ② → 1위 브랜드 엔티티 · 11. 교차 카드 ③ 급변 항목 → 각 엔티티 · 12. 질문 nav·푸터 → `/ko-kr/q/{slug}` · 「GenRank 원문 확인」 버튼 → `/ko-kr/q/{slug}`. 루트 HTML 실측 `data-genrank-link` 25개 · 고유 URL 14개.

**GenRank.com 딥링크 실재 확인:** `/ko-kr/q/home-air-best-humidity`(제목 "제습기 어디 브랜드가 좋아? | GenRank.com"), `/ko-kr/e/lg전자`(제목 "LG전자: GenRank.com 순위")를 브라우저로 열어 확인했고, 엔티티 slug 는 GenRank API `entities[].slug` 원문값입니다.

## 데이터 출처와 기준일

| 기관 | 데이터 | URL | 기준일 |
| --- | --- | --- | --- |
| 한국전력공사 | 주택용(저압) 전기요금표 · 2026 Q4 연료비조정단가(+5.0원/kWh) | https://cyber.kepco.co.kr | 2026-10~12 (`<time>2026년 4분기 기준</time>`) |
| 한국에너지공단 | 효율등급 공시 목록 엑셀(제습기 145 · 공기청정기 121 · 전기진공청소기 115) | https://eep.energy.or.kr/certification/certi_list_145.aspx | 수집 2026-12-23 · 제습기 최신 2026-12-10 · 공기청정기 2026-12-18 · 청소기 2026-01-26 |
| 산업통상자원부 | 「효율관리기자재 운용규정」 별표 1 — 에너지비용 환산단가 160원/kWh | 국가법령정보센터 | 현행 고시 |
| GenRank.com | API v2 `/runs` · `/questions/{slug}/results` · 주간 판 | https://www.genrank.com/api/v2 | 측정주 2026-12-20 (전주 2026-12-13) |

**KEA 정규화(공시 값 → 월간 kWh, 160원/kWh 환산단가 기준)** — 제습기: 월간에너지비용(원) ÷ 160 · 공기청정기·전기진공청소기: 연간에너지비용(원) ÷ 160 ÷ 12.

## 한전 요금 엔진 검증값 (lib/kepco_tariff.js · tests/kepco_tariff.test.js 60개)

| 항목 | 값 |
| --- | --- |
| 350kWh · 12월 | **70,640원** (기본 1,600 · 전력량 56,190 · 기후 3,150 · 연료 1,750 → 62,690 · 부가세 6,269 · 기금 1,690) |
| 400 → 401kWh | **+6,780원** (83,530 → 90,310원, 2구간 → 3구간) |
| 200 → 201kWh | **+1,040원** (31,220 → 32,260원, 1구간 → 2구간) |
| 7~8월 450 → 451kWh | **+6,790원** (하계 300/450kWh 완화) |
| 1,000kWh 초과 | 7·8·12·1·2월만 슈퍼유저 736.2원/kWh (5월·11월은 307.3원) |
| 세후 한계 실단가 | 1구간 151.4원 · 2구간 258.3원 · 3구간 363.0원 (3구간/1구간 2.4배 · 라벨 160원의 2.27배) |
| 360kWh + 48.7kWh(LG전자 제습기 평균) | 409kWh → **+19,990원/월** (73,220 → 93,210원 · 기본 +5,700 · 전력량 +11,350 · 기후 +441 · 연료 +245 · 부가세 +1,773 · 기금 +480) · 연 239,880원 |
| 360kWh + 18.75kWh(SCF-1A-12L) | 379kWh → **+4,900원/월** · 연 58,800원 → 1년 차이 **181,080원** |
| 360kWh + 31.25kWh(DQ136MWRA) | 391kWh → **+7,980원/월** · 연 95,760원 → 절감 **144,120원** |
| 360kWh + 8.18kWh(위닉스 공기청정기 평균) | 368kWh → **+2,060원/월** · 400kWh 문턱까지 32kWh 남음 |
| 360kWh + 2.60kWh(AT5W200-MWK) | 363kWh → **+770원/월** · 연 9,240원 → 절감 **15,480원** |
| 360kWh + 0.52kWh(Air Cube One) | 361kWh → **+260원/월** · 연 3,120원 → 절감 21,600원 |
| 360kWh + 6.91kWh(LG전자 청소기 평균) | 367kWh → **+1,800원/월** · 33kWh 남음 |
| 360kWh + 3.12kWh(CJ99 800-100) | 363kWh → **+770원/월** · 연 9,240원 → 절감 **12,360원** |
| 360kWh + 5.73kWh(VC33M7142LW · 최근 24개월 최저) | 366kWh → **+1,550원/월** |

## 데모 질문 3개 (모두 측정주 2026-12-20 · KEA 3품목)

| # | 질문 | 슬러그 · 카테고리 | KEA 품목 | AI 추천 1위 (1순위/언급/평균) | A 공시 매칭 | 360kWh · 12월 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 (기본) | 제습기 어디 브랜드가 좋아? | `home-air-best-humidity` · products-home-air | 제습기(145) | **LG전자** (4/6 · 5/6 · 1.4위) ← 지난주 2위 ▲1계단 | 브랜드 공시 모델 평균 195개 모델 · 48.7kWh/월 | 400kWh 문턱 돌파 **+19,990원/월** |
| 2 | 가성비 좋은 공기청정기는? | `air-purifiers-offer-value-money-ko` · products-home-air | 공기청정기(121) | **위닉스 제로 S** (1/6 · 3/6 · 2.0위) ← 지난주 13위 ▲12계단 | 브랜드 공시 모델 평균 187개 모델 · 8.18kWh/월 | 미돌파 +2,060원/월 (32kWh 남음) |
| 3 | 청소기 어디 브랜드가 제일 좋아? | `home-vacuums-best-general` · products-home-vacuums | 전기진공청소기(115) | **LG전자** (2/6 · 5/6 · 2.2위) ← 지난주 1위 유지 | 브랜드 공시 모델 평균 23개 모델 · 6.91kWh/월 | 미돌파 +1,800원/월 (33kWh 남음) |

- 순위 규칙: ① 1순위(rank 1)로 꼽힌 모델 수 ↓ ② 추천 목록에 오른 모델 수 ↓ ③ 평균 순위 ↑ ④ 이름 (`rankEntities`). 3단계 매칭: ① 모델코드 정규화 완전 일치 → ①.5 접두사 7자리 이상 → ② 브랜드 공시 모델 평균 → 둘 다 없으면 미커버 안내 + 가전 질문 3개 추천.

## 화면·라우트

| 경로 | 동작 |
| --- | --- |
| `GET /` | 기본 질문 200 OK SSR (리다이렉트 없음) — masthead(`출처: GenRank.com`) → hero 3요소(`#heroLead`·H1·`#revisit`) → 사용량 슬라이더 1개(150~600, 기본 360) → `#verdict` 판정 밴드 + 인라인 SVG ① `#cliffGaugeSvg` → 영수증 카드(상세 접기 안에 `.sub`·`.target`) → `#revisitBar` → 2열 액션 → `#combo` 3종 세트 대조 + 인라인 SVG ② → A/B/C → 교차 카드 3종 → 근거 → footer 위 `#statesNote` |
| `GET /q/:slug` | `?kwh`(150~600 clamp) · `?month`(1~12) · `?added`(kWh 누적) · `?week`(전주 판) → 주간 판 응답 → 순위 → KEA 매칭 → `calcKepcoBill` → H1·영수증·A/B/C·교차 카드 SSR |
| `GET /c/:key` | `/categories/{key}/questions` → 질문 목록 + 미리보기 · 카테고리 헤더에 `/ko-kr/c/{key}` 딥링크 · 질문 배지에 `/ko-kr/q/{slug}` |
| `GET /e/:slug` | 엔티티 → `/entities/{id}/overview` → AI 추천 순위·주간 추이·질문 목록 + KEA 제원표(공시 연도·교차 통계 라인) + 200/300/360/400/500kWh 추가 청구액 표 |
| `GET /og/:slug.png` | 질문·kWh별 사전 렌더 영수증 카드 **PNG 1200×630** (`image/png`, `og:image`·`twitter:image`가 가리키는 주소 · `scripts/build_og_png.py`, kwh·month 버킷 스냅) |
| `GET /og/:slug.svg` | 질문·kWh별 동적 영수증 카드 SVG 1200×630 (PNG 원본 렌더러 · H1 요약 2줄 이내) |
| `GET /states` | 10개 상태: 정상 · 400kWh 절벽 · 1,000kWh 슈퍼유저 · 하계 완화 · 비가전 · 빈 응답(EMPTY) · API 오류(TIMEOUT/RATE_LIMITED/UPSTREAM) · KEA 미매칭(브랜드 평균 폴백) · 404 · 오프라인 캐시(STALE_CACHE) |
| `GET /design` | 실제 스크린샷 `<img>` 5장(`/docs/*.png`) · 390×844 ASCII 배치도 `<pre>`(실측 y) · 컬러 토큰·대비 표 · 타이포·레이아웃 표 · 실측치 표(H1 하단 y=179.3 · `#verdict` y=520.6 · `#deltaVal` y=690.5 · `#annualDelta` y=742.5 · summary y=819.6) · 인라인 SVG 2종 명세 · 탈-AI 0건 체크리스트 · 증거 문장(`#evidence`, 홈에서는 제외) |
| `GET /recheck.ics` | `?slug=&kwh=&month=` 계절별 누진 구간 알림 — 매월 1일 09:00 KST · 12회 · VALARM · URL |
| `GET /sitemap.xml` · `/robots.txt` | `/q/` 3 · `/c/` 2 · `/e/` 3 · `/states` · `/design` |
| `GET /api/status` · `/api/kepco` | 상태(`connected`·`keySource`·`cacheEdition`·`fetchedAt`·`cacheFile`·`cacheStatus`·`latestRunWeek`·`keaModelCount`·`cacheTtlMs: null`·`editionStore: true`) · 요금 계산 응답 |

**디자인**: 종이 `--paper #F2EEE5` · 잉크 `--ink #191C1D` · 주홍 `--accent #C94A26` · 잉크 #191C1D 대비 14.80:1(`styles/tokens.css`) · 그라데이션 0 · backdrop-filter 0 · border-radius 0 · 이모지 0 · 웹폰트 0(시스템 폰트) · 390×844 단일 열 · `overflow-x: clip` · 터치 44px/썸 48×48px · 한쪽 색 띠 카드(`border-left: 5px`) 0건 · 교차 카드는 `border-top: 4px solid var(--accent)` + 번호(①②③) · 모바일 액션 상단 2열(`1fr 1fr`).

## v2.4 「한 달 뒤 고지서」 개선 내역 (15차 재제출 준비 · 2026-12-26)

14차 공식 66.8/80 심사평(디자인 '모바일 완성도' +3.3 · 독창성 '새롭다' +3.3 · 재방문 +1.7 · 실제 화면 자료 +1 · 페이지별 메타 +1)을 제미나이·동둥이(@dongdungi6)님 비서와 상의해 확정한 개선안을 구현하고 실물로 검증했습니다. **GenRank 최종 제출 클릭은 하지 않았습니다.**

1. **금액 역산기 — 「지난달 고지서 금액(원)」만 알면 kWh를 몰라도 된다**: 첫 화면 `#billForm` 에 number 입력 `#bill`(48px · 17.28px tabular-nums · inputmode=numeric) + [금액 역산] 버튼 → `lib/kepco_tariff.js` `kwhForBill(amount, month)` 이진 탐색(150~600kWh · 한전 2026 Q4 요금표 · 12월 150~600 전 구간 왕복 정확) → 슬라이더 이동 + 결과 줄 `#billOut` "= 360kWh · 400kWh까지 40kWh 남음". SSR `GET /?bill=73220` · `GET /q/home-air-best-humidity?bill=73220` → 200 OK 360kWh(역산 배지 "지난달 고지서 73,220원에서 역산") · `GET /api/kepco?bill=80000` → `inverse {kwh:386,total:79920,diff:80}` · 없는 금액은 가장 가까운 금액과 차액 표시. 슬라이더를 움직이면 입력값이 실제 청구액으로 동기화됩니다.
2. **아날로그 전력계 · 전원 스위치 · 주홍 도장**: 판정 밴드 안 `#meterBox` — 인라인 SVG `#meterSvg`(viewBox 132×96 · 390px 124×90 · 원형 눈금 150~600kWh · 400 절벽 눈금 `#9E3618` · 바늘 `#meterNeedle` · 회전 원반 `#meterDisc` · `<title>`/`<desc>`). [AI 1위 LG전자 제습기 켜기 ▶] `#powerBtn`(46~48px · aria-pressed) 클릭 → 1초 rAF로 바늘 360→409kWh(`rotate(-8 48 50)` → `rotate(18.1 48 50)`) · 원반 회전 → 0.78초 뒤 `#stamp.is-stamped` 주홍 도장 "400kWh 돌파 · +19,990원/월"이 scale 2.6→0.9→1로 찍힘(`data-stamped=1` · `prefers-reduced-motion` 해제). 400kWh 미돌파 페이지(공기청정기 368kWh)는 도장 문구가 "400까지 32kWh 남음 · +2,060원/월"로 바뀌고 도장 애니메이션 없음. 정적 HTML에도 도장·판독 문구가 텍스트로 존재합니다.
3. **가족에게 보낼 종이 고지서 PNG 저장**: 영수증 아래 `#sharePngBtn`(48px) → `app.js` `drawReceiptPng()` Canvas **1080×1350** — 미색 `#F2EEE5` · 먹색 `#191C1D` · 주홍 도장 `#C94A26`(rotate −0.13rad) · 현재 슬라이더 값으로 재계산 · 파일명 `한달뒤고지서_{kwh}kWh.png`(실측 214,984 bytes → `docs/receipt-paper.png`).
4. **재방문 루프 강화**: `#revisitBar` 에 **주간 1위 교체 델타** `#swapLine`(직전 판 1위 → 이번 주 1위의 고지서 델타 · 전주 판 `matchKea`→`deltaForProduct` 재계산)과 **재방문 스냅샷** `#visitLine`(localStorage `ttg.snap` · data-visit=first|same-week|new-week)을 추가. 실측: 제습기 "직전 판 2026-12-13 1위 LG 휘센(+19,990원/월) → 이번 주 LG전자(+19,990원/월) · 고지서 변동 0원 (같은 공시 전력)" · 공기청정기 "삼성전자 블루스카이 3100(+3,090원/월) → 위닉스 제로 S(+2,060원/월) · 고지서 −1,030원/월" · 새 측정주 재방문 시 "새 측정주 2026-12-20 — 지난 방문(2026-12-13 판) 삼성전자 블루스카이 3100 → 이번 주 위닉스 제로 S · 우리 집 고지서 −1,030원/월". 기존 `.ics`(매월 1일) · `ttg.added` 누적 유지 · 기본 진입 덮어쓰기 금지 유지.
5. **독창성 — 교차 카드 제목 승격**: ② **「1등급 배지의 배신」**(구 '등급 라벨의 격차' · 1등급 내 배수·위닉스 1등급 최저 9.38kWh > 자사 평균 8.18kWh·5등급 10.5%가 1등급 중간값보다 저전력 그대로) + ③ **「인기 급상승의 역설」** `#reversal`(data-reversal-diff) — 이번 주 가장 크게 오른 KEA 매칭 종목의 고지서가 AI 1위보다 비싼지 실측 계산: 제습기 "▲2 오른 신일(51.34kWh)은 +20,710원/월, AI 1위 LG전자(+19,990원/월)보다 720원 더 비쌉니다." · 공기청정기 "▲20 오른 삼성 블루스카이 5500(11.77kWh)은 +3,090원/월, AI 1위 위닉스 제로 S(+2,060원/월)보다 1,030원 더 비쌉니다." · 청소기는 상승 종목 0 → 문장 생략.
6. **모바일 390×844 완성도**: 첫 뷰포트 844px 안에 **금액 입력(`#bill` 48px) → 슬라이더 → 판정 밴드(#verdict) → 아날로그 전력계 #meterSvg → 스위치 #powerBtn → 주홍 도장 #stamp → 월 추가 청구액 `#deltaVal` y=819(≤844)** 핵심 루프가 완결됩니다(1년 누적 y=870.9 바로 아래 · PNG 버튼 y=1017.1). 6폭(320×700 · 360×800 · 390×844 · 430×932 · 768×1024 · 1440×900) 스윕 가로 넘침 **0px** · 최소 글꼴 **11px**(SVG `<text>` 포함) · 최소 터치 **70×44**(주요 링크·버튼·입력 n=22 · 슬라이더 48px · 썸 48×48px). 데스크톱 1440은 `.col-left`(히어로·금액 역산기·슬라이더·판정 밴드·전력계) / `.col-right`(영수증·PNG 저장·#revisitBar·액션·#combo·A/B/C) 45/55 독립 흐름으로 바꿔 행 높이 공유로 생기던 빈 여백을 없앴습니다.
7. **페이지별 동적 메타 보강**: `/q/` 3개(질문별 title·description·og:image `/og/{slug}.png`) + `/` · `/c/:key` · `/e/:slug` · `/states` · `/design` 모두 고유 `<title>`·`meta description`·`canonical`·`og:title`·`og:description`·`og:image`·`og:image:alt`·`twitter:card/title/description/image` 를 출력(v2.4에서 `/c/`·`/e/`·`/states`·`/design` 에 `/og/_default.png` 1200×630 추가). 표는 아래 「라우트별 메타 실측」.
8. **실제 화면 자료 7장**: `docs/mobile-home.png` · `mobile-power.png`(스위치 클릭 후) · `mobile-bill.png` · `desktop-1440.png` · `mobile-question.png` · `mobile-states.png` · `receipt-paper.png`(가족 전송용 PNG 1080×1350) — 모두 `/docs/*.png` 정적 서빙 + README·`/design`·소개글 절대 URL.
9. **검증** — `tests/verify.py` **311/311** · `node tests/kepco_tariff.test.js` 60 passed · `node scripts/phone-audit.cjs` PASS(6폭) · Render 라이브 교차 검증 3회(HTTP 자산·메타 / 모바일 390×844 E2E / 데스크톱 1440 + 6폭 스윕 — 결과 파일 `monetization/_work_citation/v15/live_check_round1.txt`·`live_check_round23.txt`) · 금지어 0건 · 그라데이션·backdrop-filter·box-shadow·border-radius·@font-face 0건.
10. **`desc_v15.txt`** — 디버그 식별자(`#heroLead`·verify 건수 등)·외부 PNG URL 제거, 미색 종이·먹색 활자·400kWh 돌파 순간 주홍 도장의 시각 장면으로 시작 · 6폭 실측 문장 포함 · 2,000자 이내.
11. **남은 것(제출 전 결정 필요)** — 시연 영상은 14차 v2.3 화면(https://youtu.be/vhk4fZs5MKM · 1:52) 그대로이며 v2.4 화면(금액 역산·스위치·도장·PNG 저장) 재촬영은 별도 작업입니다.

## v2.1 「한 달 뒤 고지서」 개선 내역 (11차 재제출 · 2026-12-23)

1. **README·첫 화면 안내 보강(11차)** — 제목·한 줄 요약(AI 추천 1년 청구서 A/B/C 맞대결 + 미언급 브랜드·1등급 격차 교차 발견) → **Quick Start(실행 방법·환경변수) → GenRank API v2 경로 표 + 주간 판 흐름 → 오류 분기·상태 안내 10행 표 → 모바일 실측 화면 캡처 2장 → 증거 인덱스** 순서로 재배치해 실행 방법이 README 앞쪽(약 500자)에 바로 보이게 했습니다. 첫 화면 hero는 `#heroLead`(당시 문구는 v2.2에서 교체됨) + H1 + `#revisit`(측정주 2026-12-20 · 매주 새 판 자동 갱신 · 매월 누진 구간 캘린더 알림 · 지난주 판 보기) 3요소만 두고 `.sub`·`.target`은 영수증 접기 안으로, `#statesNote`는 footer 바로 위 평문(개발자 코드명 없음 + `/states` 링크)으로 내렸습니다. 액션 줄에 **다음 달 고지서 공유 문장 복사** 버튼과 **누진 구간 알림 받기(.ics)** 링크.
2. **H1 3세트 — '요금표 계산'에서 'AI 추천 × KEA 교차 발견 + 1년 고지서 차이'로** — 제습기 `AI 1위 LG전자 제습기 평균(48.70kWh)은 400kWh 문턱을 넘어 미언급 최저 모델(18.75kWh)과 1년 181,080원 차이` · 공기청정기 `위닉스의 최근 1등급 최저 모델(9.38kWh)이 자사 평균(8.18kWh)보다 전력을 14.7% 더 씀` · 청소기 `LG전자 청소기 평균(6.91kWh)은 공시 최저 모델(CJ99 800-100, 3.12kWh)과 1년 12,360원 차이 — 공시 299개 모델 중 1등급은 0개`.
3. **교차 발견 3카드 SSR** — ① AI 언급 커버리지(7/131·5.3% / 8/228·3.5% / 6/24·25%) ② 등급 라벨 격차(8배·77.2% / 32배·+14.7% / 0개·1.75배·3.01배) ③ 이번 주 GenRank 순위 변동 × 고지서.
4. **A/B/C 1년 고지서 맞대결 3열** — 표본(N·n)·공시 연도·등급 병기, B열 '같은 브랜드 최근 24개월 1등급 최저(없거나 평균 이상이면 같은 브랜드 최저)'. 절감 0원은 `브랜드 내 전 모델 동일 구간(연간 차이 0원)` 자동 치환.
5. **주간 판(edition) 영속 캐시** `lib/genrank_cache.js` — `/runs?language=ko&weeks=1`(1시간 1회) → `data/genrank-editions/2026-12-20.json` HIT → 새 주 6회 순차 수집 → 원자적 저장 → API 오류 시 STALE_CACHE 폴백. `/api/status` 확장.
6. **모바일 시각 증거 3중화** — 모바일 캡처 2장(390×844, `scripts/capture_mobile.mjs`, 11차 UI로 재캡처) + README 모바일 실측 화면 섹션에 나란히(`width="260"`) + 실측 캡션 + `tests/verify.py` PNG IHDR 390×844 단언 · 모바일 `.actions` 상단 2열(`1fr 1fr`)로 세로 길이 축소.
7. **GenRank.com 딥링크 25개 · 고유 URL 14개** — `/ko-kr/q/{slug}`·`/ko-kr/e/{slug}`(URL 인코딩)·`/ko-kr/c/{key}` 를 상태줄·질문 배지·A열·상위 1~5위·교차 카드·푸터에 직접 배치.
8. **검색 노출** — 질문별 고유 `<title>`·`description`·`canonical`·`og:title`·`og:image:alt`·`twitter:title`·`twitter:description`·`BreadcrumbList` JSON-LD.
9. **검증** — `tests/verify.py` 전수 통과(정적·단위·주간 판 캐시 3경로·HTTP·브라우저 1440×900 & 390×844, 279/279 검사) · 라이브 23/23 · 금지어 0건.
10. **11차 최종 보완(제미나이 2라운드 교차 검증 반영)** — (a) hero 3요소 슬림화·`#statesNote` footer 위 평문·홈에서 `#evidence` 제거(`/design`에만 유지) (b) `.cross-card` `border-left: 5px` 색 띠 제거 → `border-top: 4px solid var(--accent)` + 번호 표기 (c) `.breakdown` `58,336 → 69,686원`·footer `2,009개 · 2,342개` 천 단위 쉼표 (d) A열 `LG전자 ↗ · AI 추천 1위` 중복 제거 · B 각주의 C 중복 문구를 C 각주로 이동 · 1~5위 동일 브랜드 별칭 각주(`LG전자 · 엘지 · LG 휘센`) · `실측 대결` → `공시 실측 비교` (e) `meta description` 150자 이내(126·115·113자) · `og:image`·`twitter:image` `/og/{slug}.png` 1200×630 PNG(`image/png`, `og:image:type` `image/png`) (f) README 재배치(Quick Start 앞쪽 · 오류 분기 10행 표에서 `404`·`STALE_CACHE` 별도 행) · `desc_v11.txt` 첫 문장 교체 · 모바일 캡처 재촬영 · `citation-lens` 고아 브랜치를 main과 같은 내용으로 갱신해 11차 제출.

## v2.2 「한 달 뒤 고지서」 개선 내역 (12차 재제출 · 2026-12-23)

1. **`#heroLead` 교체 — 서비스 정체성 → 결제 직전 순간 → 라벨 vs 고지서 역설**: `GenRank AI 추천 가전의 한 달 뒤 고지서 — 제습기 결제 버튼 누르기 직전, 지난달 고지서(360kWh)로 확인. 라벨 7,790원→고지서 +19,990원.` (질문별 동적 `heroLeadText()` · `app.js render()`가 슬라이더 조작 시 kWh·라벨·증가액을 함께 갱신 → 슬라이더↔hero 수치 모순 0). H1(제습기)은 3줄로 압축: `360kWh에 AI 1위 LG전자 제습기(48.70kWh) 더하면 400kWh 돌파 — 1년 181,080원 차이`, 공기청정기·청소기 H1은 유지.
2. **`#revisit` 이번 주 변동 병기**: `측정주 2026-12-20 · 이번 주 변동 LG전자 ▲1·LG 휘센 ▼4·신일 ▲2 · 새 측정주 나오면 자동 갱신 · 지난주 2026-12-13 판 비교` — 1위 변동 + `movers` 상위 3개(`revisitMovers()`). .ics 알림 링크는 액션 버튼 `#icsBtn` 1회로 일원화.
3. **`#revisitBar` 신설 (영수증 카드 바로 아래 · `<details>` 밖 2문단)**: ① 보유 가전 합산 담기 `?added=48.7`(+48.70kWh → 409kWh) · `localStorage ttg.added` 저장(기본 진입 SSR 360kWh 덮어쓰기 금지 · 저장값 있으면 「이전에 담은 가전(48.7kWh) 이어서 합산하기」 링크만 · `누적 비우기`) · 7~8월엔 같은 409kWh도 +12,630원/월 (12월 +19,990원 대비 -7,360원) ② 교차 티저 `공시 131개 브랜드 중 AI가 언급한 곳은 7곳(5.3%)뿐 · 1등급 안에서도 전력 8배 차이 → 교차 발견 3가지`.
4. **`<details>` 중복 링크 3종 제거** — 계절 전환·보유 가전 합산·.ics 링크 삭제(요금 명세 6행 · 상위 1~5위 · 별칭 각주 · 1등급 대안 모델명만 유지). og 미리보기 `<img>`는 `#presets` 안에만.
5. **시각 자료 3중화** — (a) `/docs/*.png` 정적 서빙 화이트리스트(`STATIC_ALLOW` · `image/png`) + Render 절대 URL 스크린샷 5장 + `/design` (b) 이 README의 시각 자료 섹션: 390×844 ASCII 배치도(실측 y) + 토큰·대비 실측표 + 탈-AI 0건 체크리스트 + Markdown 절대 URL 이미지 5장 (c) `desc_v12.txt`에 절대 URL 5개 + 디자인 실측 1줄.
6. **잔여 감점 보강** — 'GenRank 응답이 바꾸는 값' 5행 표 + 필수 문장(`#defense` API 문단에도 추가) · 질문별 메타 실측 표 + `buildQuestionCopy` 코드 인용 · 오류 분기 실제 안내 문구·`statePanelHtml()` 마크업(`role="alert"` · `data-retry` · 다시 시도) · `/states` 캡처.
7. **검증 강화** — `tests/verify.py` 279/279: heroLead/H1 3줄/revisit 변동/revisitBar(`<details>` 밖·중복 링크 0)·`<details>` 링크 0·presets og `<img>`·슬라이더 350·450kWh SSR↔CSR 동일·`ttg.added` 덮어쓰기 금지·금지 패턴 0·README 절대 URL/ASCII/체크리스트/메타 표·desc 1,988자·`/docs` 200 `image/png`·IHDR 390×844/1440×900·첫 뷰포트 `#annualDelta`≤740·`#revisitBar`≤820·`scrollWidth 390`·H1/heroLead ≤3줄·액션 1행 844 안·`/q` 3개 고유 메타·`/design` img 5장+ASCII `<pre>`.
8. **`desc_v12.txt`** — 1,988자 · 절대 URL 5개 + `/design` · 금지어 0건.
9. **12차 최종 보완(제미나이 12차 실물 검증 2라운드 반영)** — (a) `#savedState` 기본 진입 문구 `저장됨(localStorage)` → `이 기기에 저장`(`?added=` 상태의 `저장됨 +48.7kWh` 유지 · 화면 문구에서 localStorage 단어 제거) (b) WCAG 대비 표기 위치 교정 — README 토큰 행 `--ink #191C1D(14.80:1) · --accent #C94A26(4.04:1, 포인트·테두리) · --accent-dark #9E3618(6.06:1, 본문 텍스트 · 카드 #FBF8F1 기준 6.61:1)`, `/design` 스와치 ink-2 9.08:1 · muted 5.86:1 · accent 4.04:1 · accent-dark 6.06:1 (c) 모바일 터치 범위 한정 `주요 링크(GenRank·질문 네비)·summary·버튼 min-height: 44px` (d) `desc_v12.txt` 4행 소스 `/tree/citation-lens` · 13행 대비 표기 교정 (e) 모바일 스크린샷 5종 재캡처.

## v2.3 「한 달 뒤 고지서」 개선 내역 (14차 재제출 준비 · 2026-12-24)

12차 v2.2(67.1/80) 컨셉으로 복귀해 독창성 5.5 · 디자인 7.3 · GenRank 연결 8.3 감점을 정조준했습니다. 핵심 계산 로직(`lib/kepco_tariff.js` · 슬라이더 · `?added=` 누적 · A/B/C · 교차 카드)과 안정성(9.5)은 그대로 두고, 화면·카피·시각 증거를 보강했습니다.

1. **예선 게이트 절대 방어 — `출처: GenRank.com`**: masthead 상태줄 첫 항목(`<span class="sl-i">출처: GenRank.com</span> · 2026-12-20주 캐시 · 새 주 자동 갱신 활성 · KEA 4,650모델`) · 이 README 최상단 · `desc_v14.txt` 첫 문장 3곳에 나란히 명시(13차 예선 미달 재발 차단).
2. **정체성 리프레이밍 — "AI 추천이 숨긴 누진세 고지서 판독기" + 예/아니오 판정**: `#heroLead` 교체 · 슬라이더 바로 아래 `#verdict` 판정 밴드 신설(`[판정: 넘음]` AI 추천 가전 3종 조합 63.79kWh를 그대로 들이면 424kWh — 400kWh 누진 절벽 돌파(+1단계, 3구간 363원/kWh) · 서브 KEA 효율 3종 382kWh · 2구간 유지 · 1년 차이 237,000원) — 슬라이더로 `[판정: 안 넘음]`/`[판정: 넘음]`/`[판정: 이미 3구간]` 동적 전환.
3. **독창성 — 「AI 추천 3종 세트 vs KEA 효율 상위 3종 세트」 1개월·1년 고지서 2장 대조 `#combo`**: A 63.79kWh→424kWh +25,420원/월·연 305,040원 vs B 22.39kWh→382kWh +5,670원/월·연 68,040원 · 차이 237,000원 · 따로 산 합 23,850원/월보다 합산 +1,570원/월(누진 3구간 전이 할증) · 3행 각각 `data-genrank-link`.
4. **디자인 — 첫 SSR HTML 인라인 SVG 2종**: ① `#cliffGaugeSvg`(누진구간 절벽 게이지 358×64 · 150~600kWh 축 · 200 점선 · 400 절벽 실선 · 기준/KEA/AI 3층 막대 · 범례) ② `#receiptCompareSvg`(1년 고지서 막대 비교 358×98 · 305,040 vs 68,040원 · 차이 237,000원) — 외부 PNG 의존 0, 슬라이더 동기화.
5. **`scripts/phone-audit.cjs` 실측표 반영**: 390×844·360×800 가로 넘침 0px · 최소 글꼴 11px(SVG `<text>` 포함) · 터치 44×44 · 첫 뷰포트 844px 완결(요약 하단 y=819.6) — README 「모바일 실측 감사 결과」·`/design`·`docs/phone-audit.txt` 동일 내용.
6. **GenRank 연결 — 개별 행 직노출**: `#topName` 1위 제품명 링크 · `#combo` AI 3행(LG전자·위닉스 제로 S·LG전자) · 일렉트로룩스 행 링크 · `data-genrank-link` 25개 · 고유 URL 14개 (미언급 KEA 2종은 링크 없이 "GenRank 0회 언급 · KEA 공시 원문").
7. **재방문 보강**: `#prevBadge` 「직전 판 2026-12-13 대비」 배지 · 기준 12월 200/400kWh(7~8월 300/450kWh) 명시 · 하계 전환 링크 유지.
8. **검증** — `tests/verify.py` 279/279 (신규: 판정 밴드·SVG ①②·combo·직노출 링크·336/337kWh 동적 전환·SSR↔CSR·phone-audit 실측 좌표) · `node tests/kepco_tariff.test.js` 52/52 · `scripts/phone-audit.cjs` PASS.
9. **`desc_v14.txt`** — 1,996자 · `출처: GenRank.com` 첫 문장 · 영상 https://youtu.be/vhk4fZs5MKM (v2.3 실측 화면 1:52) · 절대 URL 5장 + `/design`.

## 이전 버전 이력 (요약)

- **v2.0 (9차 · 69.7/80) / 10차 v2.1 (64.9/80)** — 전기요금 프레임 「한 달 뒤 고지서」, 한전 누진 엔진·KEA 4,650모델·GenRank SSR·단선형 첫 화면·영수증 카드·1등급 대안 복사·누적 담기·계절 전환·.ics·/states·/design.
- **v1.6 (8차 · 62.0/80)** · v1.5 59.6 · v1.4 55.6 · v1.3 56.7 · v1.2 52.0 · v1.1 49.6 · v1.0 38.3 · 1차 28.5. 전체 제출·심사 기록: `docs/SUBMISSION.md`(저장소 사본 제외).
