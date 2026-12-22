# Citation Lens — AI 답의 근거 공백(Citation Gap)·합의 붕괴 진단 & 다음 행동 처방

> **GenRank.com 개발 트랙 공모전(2027, 1/11 마감) 출품용 MVP — v1.2**
> 질문 하나로 6개 AI 서비스 답변의 **인용 출처를 해부**하고, **6개 AI 합의도(같은 출처를 보고 답했는가) · 빠진 1차 출처(근거 공백) · 지금 무엇을 해야 하는지(다음 행동 처방)** 를 제시하는 웹 앱입니다.
> 데이터 출처: [GenRank.com](https://www.genrank.com/ko-kr) 공개 API v2 · 공개 에디션 2026-52주
>
> **공개 배포** <https://citation-lens.onrender.com> · **정적 체험판(GitHub Pages)** <https://wonjin990101-afk.github.io/won.jin/citation-lens/> · **시연 영상(1:56)** <https://youtu.be/T6kw-kn46Tw>

한 줄 소개: **“AI는 답을 내기 전에, 무엇을 읽었을까.”** — 그리고 그 답이 **무엇을 읽지 않았는지**까지.

---

## v1.2에서 새로 생긴 것 (3차 심사평 반영 요약)

1. **‘출처 감사’ → ‘근거 공백(Citation Gap) & AI 합의 붕괴 진단 + 다음 행동 처방’**
   - **AI 합의도(0–100)**: 출처를 인용한 AI 쌍들의 출처 집합 자카드 유사도 평균. 출처를 공유한 AI끼리 이은 **합의 집단(연결 요소) 수**, 다른 AI와 출처를 전혀 공유하지 않은 **고립 AI**를 함께 계산합니다. 예: 치과 질문 — `AI 합의도 5.2/100 · 합의 붕괴 · 합의 집단 3개(4·1·1) · 고립 AI 2곳(Claude, Gemini) · 같은 출처 공유 AI 쌍 3/15(20%)`.
   - **1차 출처 공백 진단**: 공공·언론·참고자료(1차 출처 3종) 중 **0건인 유형을 자동 추출**하고, 이번 주 전체 출처 지수의 1차 출처 비중·2차 자료 비중·공식 안내(officialHint) 인용 수와 비교합니다. 예: 치과 질문 — `공백 2종(언론 0건 · 참고자료 0건)`, 이커머스 — `공백 3종(공공·언론·참고자료)`.
   - **다음 행동 처방 카드 3장**: ① 근거 공백 보완(빠진 유형별로 지금 만들 페이지·자료·구조화 데이터를 구체 문장으로), ② AI 합의 붕괴(고립 AI별로 그 AI가 본 출처 유형과 보강할 자료), ③ 오늘의 실행(공백 보완 → 원문 검증 → 브리프 공유). **‘실무 액션 브리프’를 Markdown·Slack 형식으로 1클릭 복사**합니다.
   - 첫 화면 질문 행에도 저장 전에 **`한 줄 발견`(AI 합의도 · 1차 출처 공백 · 편중)** 과 **`6개 AI 합의 구조`** 배지가 바로 보입니다.
2. **첫 화면에서도 저장 전에 보이는 주간 변화 프리뷰**
   - GenRank API v2 `GET /questions/{slug}/results?language=ko&week={전주}`로 **직전 측정 주 실응답**을 받아 현재 주와 비교합니다. 첫 화면 질문 행의 `주간 변화 프리뷰 — 전주(2026-12-13) 대비 근거 점수 54→62 (▲8점) · 1차 출처 3→2 (▼1건) · 교차 인용률 8%→31% (▲23%p) …` 배지와 보고서 상단 `.week-preview` 박스로 보여 줍니다. 체험 모드에는 같은 API 응답(2026-51주, 방법론 v7.1)으로 계산한 전주 스냅샷을 `demo-data.js`에 내장했습니다.
   - 질문 행의 **`저장하고 매주 추적`** 버튼으로 그 시점이 **내 기준점(스냅샷)** 이 되고, 측정 주가 바뀌면 ‘내 저장 시점 대비’(diff)로 계속 비교합니다.
3. **결과 → 다음 행동이 보고서 상단에서 바로 이어짐**: 요약(verdict) 아래 `결과 → 다음 행동 — 근거 공백 보완 처방 · 실무 액션 브리프 복사 · 원문 링크 검증 · 브리프 공유` 링크 줄과, 바로 이어지는 **01 근거 공백 & 다음 행동** 섹션(빠른 이동 4버튼 + 합의·공백 진단 카드 + 처방 카드 + 복사 버튼).
4. **새 측정 주 확인 → 갱신**: `GET /api/genrank/runs?language=ko&weeks=2`로 최신 완료 측정 주를 확인하는 **`새 측정 주 확인`** 버튼(첫 화면 상태 줄·보고서 헤더). 새 측정 주면 `x-citationlens-refresh: 1` 헤더로 서버 5분 캐시를 건너뛰고 실응답을 다시 받아 화면을 갱신합니다.
5. **GenRank.com 질문 링크가 첫 HTML에 데이터 옆에 그대로**: SSR 첫 HTML의 각 질문 행에 `data-genrank-url` + **URL 텍스트**(`www.genrank.com/ko-kr/q/{slug}`) + 클릭 링크 `https://www.genrank.com/ko-kr/q/{slug}` + 카테고리 순위 링크. `index.html`에도 초기 질문 데이터(`#initial-questions-json` + `<noscript id="initial-questions">`)를 질문 옆 링크와 함께 넣었습니다.
6. **상태별 오류 UI 명문화**: 시간 초과(`TIMEOUT`) · 빈 결과(`EMPTY`) · 429(`RATE_LIMITED`/`QUOTA_EXCEEDED`) · 502(`UPSTREAM_ERROR`) · 503(`UNAVAILABLE`) · 네트워크(`NETWORK`) · 키 없음/거부 · 404 별로 **화면 제목·안내문·다시 시도 버튼**을 `ERROR_STATES` 표와 `errorPanelHtml()`로 한 곳에서 그리고, 모든 화면에 `data-error-code`를 붙입니다.
7. **디자인·반응형 텍스트 명세**: 아래 [디자인 시스템 & 반응형](#디자인-시스템--반응형-텍스트-명세-ai-심사위원용)에 색·타이포 토큰(실제 hex·대비), 레이아웃, 브레이크포인트별 전환, 390×844 검증 항목을 수치로 적었습니다.
8. **테스트**: `tests/verify.py` **112/112 통과** (합의도·공백·처방·액션 브리프 복사 2종·주간 프리뷰(체험/실시간)·`?week=` fetch·새 측정 주 확인(같은 주/새 주 갱신)·502/503/타임아웃 상태 UI·행 저장 버튼·SSR 링크 등 26개 신규).

---

## 화면 (스크린샷과 화면 구조 캡션)

### 1) 첫 화면 — 누가, 어느 순간에 여는가 + 질문 행의 구조적 발견 · 주간 변화 프리뷰 · GenRank 직접 링크

> **누가, 어느 순간에 여나** — AI 검색 답에 브랜드·제품·정책이 오를 때, 마케터·PR·에디터가 그 답의 근거가 독립적인지·1차 출처인지 10초 안에 확인해 슬랙·보고서에 붙여 넣는 순간.

![Citation Lens 첫 화면 뷰포트 — 좌측 히어로(세리프 대형 제목 "AI는 답을 내기 전에, 무엇을 읽었을까.", '누가, 어느 순간에 여나' 박스, 검색 입력+해부하기 버튼, 추천 검색어 칩) · 우측 '이번 주 출처 지수 2026-52' 표(질문 6,549·받은 답변 39,155·출처를 인용한 답변 36,970·인용 226,399, 가장 많이 인용된 출처 5곳)](docs/screenshots/desktop-01-landing-viewport.png)

![Citation Lens 첫 화면 전체 — 질문 3행 각각: 제목(세리프 20px)·메타(카테고리·측정 주·인용·출처·근거 점수·배지)·'한 줄 발견' 배지 줄(AI 합의도 5/100 (합의 붕괴) · 1차 출처 공백 2종(언론·참고자료) · 인용 65% 편중)·'6개 AI 합의 구조' 배지 줄(합의 집단 3개·고립 AI 2곳(Claude, Gemini)·같은 출처 공유 3/15쌍)·'주간 변화 프리뷰' 줄(전주 2026-12-13 대비 점수 54→62·1차 출처 3→2·교차 인용률 8%→31%·AI 합의도 1%→5%·공백 1→2종)·우측 출처 유형 mixbar·하단 'GenRank.com 질문 페이지 www.genrank.com/ko-kr/q/… ↗ · 카테고리 순위 ↗ · 저장하고 매주 추적' 버튼. 그 아래 '이렇게 읽습니다' 4항목(01 근거 공백 & 다음 행동 / 02 근거 지도 / 03 출처 성향 & 교차 인용 / 04 인용 전 확인), 데이터·한계 안내](docs/screenshots/desktop-02-landing-full.png)

### 2) API 연결 시 첫 화면 — GenRank API 실응답 우선 + 새 측정 주 확인

배포본처럼 `GENRANK_API_KEY`가 연결된 서버에서는 첫 화면 질문 3개를 **GenRank API v2 실응답**(`/questions/{slug}/results`)으로 불러와 분석합니다(12시간 브라우저 캐시, `새로고침`). 전주 스냅샷은 `?week={전주}`로 한 번 받아 `localStorage( cl_prev_v1:{slug} )`에 보관하고, `새 측정 주 확인`(`/runs`)으로 최신 완료 주를 확인해 새 주면 강제 갱신(`x-citationlens-refresh: 1`)합니다. 실패하면 체험 스냅샷으로 폴백하고 이유와 `다시 시도` 버튼을 보여 줍니다.

실제 배포본(https://citation-lens.onrender.com, 2026-12-22 `GenRank API 연결됨`)에서 찍은 화면입니다.

| 실응답 첫 화면 (상태 줄: GenRank API 실응답 · 측정 주 · 새 측정 주 확인 / 새로고침) | 실응답 질문 행 — 한 줄 발견 + 합의 구조 + 주간 프리뷰 + GenRank 링크 |
| --- | --- |
| ![실응답 첫 화면](docs/screenshots/live-2026-12-22-landing.png) | ![실응답 질문 행](docs/screenshots/live-2026-12-22-featured.png) |

![실응답 보고서 상단 — 측정 주 2026-12-20 · 방법론 7.2 · 헤더 버튼(질문 저장·링크 복사·요약 복사·브리프 복사·액션 브리프·새 측정 주 확인)](docs/screenshots/live-2026-12-22-report.png)

> `desktop-15-live-landing.png`·`desktop-18-live-new-week.png`·`desktop-16-rate-limit.png`·`desktop-19-timeout-state.png`는 `tests/verify.py`가 모의 GenRank 업스트림으로 검증할 때 캡처한 실시간 흐름 화면입니다(`desktop-18`은 `새 측정 주 확인`으로 2026-12-20 주로 갱신된 직후).

### 3) 보고서 — 요약 → 전주 대비 프리뷰 → **01 근거 공백 & 다음 행동** → 02 렌즈가 찾은 것 …

| 보고서 상단 (요약 + `결과 → 다음 행동` 링크 줄 + 전주 대비 프리뷰) | **01 근거 공백 & 다음 행동** — 빠른 이동 4버튼 · 합의 진단 카드 · 공백 진단 카드 · 처방 카드 3장 |
| --- | --- |
| ![보고서 상단](docs/screenshots/desktop-04-report-top.png) | ![근거 공백과 다음 행동](docs/screenshots/desktop-17-gap.png) |

`#gap` 섹션 구성: ① `next-actions` 4버튼(근거 공백 보완 → #gap-rx / 실무 액션 브리프 복사 / 원문 링크 검증 → #linkcheck / 공유용 브리프 → #brief), ② 좌측 `6개 AI 합의 진단` 카드 — `AI 합의도 5.2/100` + `합의 붕괴` 배지 + 합의 집단 목록(`ChatGPT · AI 브리핑 · AI 개요 · AI탭 4곳` / `Claude 1곳 · 고립` / `Gemini 1곳 · 고립`) + 같은 출처 공유 AI 쌍 3/15(20%), ③ 우측 `1차 출처 공백 진단` 카드 — `공백 2종` + `언론 0건` `참고자료 0건` 칩 + 1차 출처 2건(10%)·2차 자료 비중 90%·전체 지수 1차 출처 비중 7%·공식 안내 인용 7건, ④ 처방 카드 3장(`처방 01 근거 공백 보완` — 빠진 유형별 실행 문장, `처방 02 AI 합의 붕괴` — 고립 AI별 본 출처 유형과 보강, `처방 03 오늘의 실행`), ⑤ `실무 액션 브리프 복사 (Markdown)` · `Slack 형식으로 복사` 버튼.

| 02 렌즈가 찾은 것 (첫 발견이 'AI 합의 붕괴') | 03 근거 지도 (행 펼침) | 04 출처 성향 | 05 교차 인용 |
| --- | --- | --- | --- |
| ![렌즈가 찾은 것](docs/screenshots/desktop-06-findings.png) | ![근거 지도](docs/screenshots/desktop-05-map-open.png) | ![출처 성향](docs/screenshots/desktop-07-bias.png) | ![교차 인용](docs/screenshots/desktop-08-cross.png) |

| 06 링크 검증 | 07 인용 전 체크리스트 | 저장한 질문 → 내 기준점 대비 주간 변화(diff) |
| --- | --- | --- |
| ![링크 검증](docs/screenshots/desktop-10-linkcheck.png) | ![체크리스트](docs/screenshots/desktop-09-checklist.png) | ![주간 변화 diff](docs/screenshots/desktop-14-weekly-diff.png) |

### 4) 모바일 390×844 — 1단 스택 · 가로 넘침 없음 · 매트릭스 내부 스크롤

| 모바일 첫 화면(전체): 1단 스택, 질문 카드마다 한 줄 발견·합의 구조·주간 프리뷰·GenRank 링크·저장 버튼 | 모바일 보고서 상단: 요약 점수 카드가 위/아래 1단, 지표 3열 그리드 | 모바일 01 근거 공백: 합의·공백 카드 1단, 빠른 이동 4버튼 1단(높이 ≥44px), 처방 카드 |
| --- | --- | --- |
| ![모바일 첫 화면](docs/screenshots/mobile-01-landing.png) | ![모바일 보고서](docs/screenshots/mobile-02-report-top.png) | ![모바일 근거 공백](docs/screenshots/mobile-08-gap.png) |

| 모바일 근거 지도(행 펼침: 인용 목록+답변 원문 1단) | 모바일 교차 인용(매트릭스는 래퍼 안에서 가로 스크롤) | 모바일 체크리스트 |
| --- | --- | --- |
| ![모바일 근거 지도](docs/screenshots/mobile-04-map-open.png) | ![모바일 교차 인용](docs/screenshots/mobile-05-cross.png) | ![모바일 체크리스트](docs/screenshots/mobile-07-checklist.png) |

> 스크린샷은 `tests/verify.py`(Playwright E2E, 112개 검사)가 실제 화면을 캡처해 `docs/screenshots/`에 갱신합니다. 1440×900 데스크톱과 390×844 모바일(+2x), `file://` 체험 모드, 모의 GenRank 업스트림 실시간 흐름을 모두 포함합니다.

---

## 디자인 시스템 & 반응형 (텍스트 명세 · AI 심사위원용)

이미지를 렌더링하지 않고 텍스트만 읽어도 디자인 의도·토큰·반응형 전환을 확인할 수 있게, `style.css`에 실제로 들어 있는 값을 그대로 적습니다.

### 콘셉트 — ‘에디토리얼 포렌식 인쇄물(Editorial Forensic Print)’

- **왜 이 디자인인가**: 이 도구는 AI 답변을 **조사 보고서·판독 노트**처럼 읽는 도구입니다. 그래서 신문·인쇄 보고서의 문법을 씁니다 — 따뜻한 종이 바탕, 검은 잉크, 주홍(朱紅) 강조, 세리프 제목, 모노스페이스 수치, 1px 괘선과 각진 2px 모서리.
- **흔한 AI 생성 디자인을 쓰지 않는다**: 보라·인디고 **그라데이션 없음**, 네온 글로우·다크 대시보드 없음, 유리(glassmorphism)·블러 없음, 큰 라운드 카드·알약형 버튼 남발 없음, 웹폰트 다운로드 없음(시스템 폰트 스택만), 이모지 아이콘 없음(화살표 `→ ▲ ▼`·문자만), 그림자 없음(다이얼로그만 `9px 9px 0` 하드 오프셋), 차트 라이브러리 없음(전부 CSS 막대·색 블록·표).
- **정보 구조도 인쇄물처럼**: 모든 섹션이 `01…08` 번호 + 2px 상단 괘선(`.sec-head`)으로 시작하고, 표는 머리글 `<th scope>`·캡션을 갖습니다. 색은 장식이 아니라 **출처 유형 9종 데이터 인코딩**에만 씁니다.

### 컬러 토큰 (`:root`, 실제 값)과 WCAG 명도 대비

| 토큰 | 값 | 용도 | 대비(배경 대비) |
| --- | --- | --- | --- |
| `--paper` | `#F2EEE5` | 종이 바탕(`body`, 상단바, 페이지) | — (`theme-color`도 동일) |
| `--paper-2` | `#E9E3D5` | 보조 바탕(표 머리, 코드, mixbar 바닥) | — |
| `--paper-3` | `#FAF7F1` | 카드 바탕(합의·공백 카드, diff 박스, 다이얼로그) | — |
| `--ink` | `#191C1D` | 잉크 본문·제목·1px 괘선·반전 블록(요약) | paper 대비 **14.80:1** |
| `--ink-2` | `#34393B` | 보조 본문 | paper 대비 **10.11:1** |
| `--muted` | `#6D6759` | 캡션·메타 | paper 대비 **4.86:1** (AA 충족) |
| `--rule` / `--rule-soft` | `#CFC6B5` / `#DDD6C7` | 괘선·점선 구분 | — |
| `--accent` | `#C94A26` (주홍) | 강조 밑줄·배지·버튼 hover | paper 대비 4.04:1 (굵은 글씨·비텍스트) |
| `--accent-dark` | `#9C3517` | 강조 텍스트(작은 라벨·링크) | paper 대비 **6.18:1** (AA) |
| `--accent-light` | `#F08A62` | 반전 블록(ink 배경) 위 큰 숫자·링크 | ink 대비 **6.95:1** |
| 반전(ink 배경 위 paper 글자) | `#F2EEE5` on `#191C1D` | 요약(verdict) 블록 | **14.80:1** |

출처 유형 9종 색(`--t-*`, 색각 이상 대비해 명도·채도 다름 + 항상 텍스트 라벨 동반): 공공 `#1F6B4F` · 언론 `#B03A2A` · 참고자료 `#6B5B2A` · 포털·블로그 `#2C6A8A` · 커뮤니티 `#B36B18` · 리뷰·중개 `#8A4A63` · 쇼핑 `#9A822A` · 소셜 `#4E7C3D` · 기타 `#8B8477`.

### 타이포그래피 (시스템 폰트만, 웹폰트 요청 0건)

- **제목(세리프)**: `"Noto Serif CJK KR", "Noto Serif KR", "Nanum Myeongjo", "Batang", Georgia, serif` — 히어로 `clamp(2.35rem, 5.3vw, 4.35rem)`/1.13, 보고서 질문 제목 `clamp(1.85rem, 4.2vw, 3.3rem)`/1.18, 섹션 제목 `clamp(1.5rem, 2.6vw, 2rem)`.
- **본문(산스)**: `"Pretendard", "Noto Sans CJK KR", "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", "Segoe UI", sans-serif` — 16px/1.6, `word-break: keep-all`, `overflow-wrap: break-word`(한국어 어절 유지 + 긴 URL만 줄바꿈).
- **수치·라벨(모노)**: `"Noto Sans Mono CJK KR", "Liberation Mono", "D2Coding", ui-monospace, "SFMono-Regular", Consolas, monospace` — 메타·라벨·표 숫자(`font-variant-numeric: tabular-nums`), 레터스페이싱 `.04–.11em`.
- 지면 폭: `--max: 1180px`, 좌우 여백 `--pad: clamp(18px, 3.2vw, 40px)`.

### 레이아웃과 브레이크포인트별 실제 전환 (`style.css` 미디어쿼리)

| 구간 | 주요 전환 |
| --- | --- |
| **> 1020px (데스크톱)** | 히어로 2열 `1.55fr / .72fr`(카피 + 이번 주 출처 지수), 요약 블록 2열(`270px` 점수 + 설명), 합의·공백 진단 2열(`1fr 1fr`), 출처 성향 2열, 근거 지도 행 5열(`178px │ 이름 │ 지문 │ 34px │ 18px`), 다음 행동 4열, 섹션 목록 4열 |
| **≤ 1020px (태블릿)** | 히어로 1열(지수 노트 `max-width:540px`), 요약 1열(점수 카드가 위, 숫자 76px 우측 정렬), **합의·공백 카드 1열**, 다음 행동 2열, 출처 성향·근거 지도 상세 1열, 읽는 법 4→2열 |
| **≤ 760px (모바일·큰 폰)** | 상단바 56px(`brand-sub`·`nav-ext` 숨김, 연결 버튼 11px), 검색창 세로 스택(입력 아래 2px 밑줄, 버튼 좌측 정렬), 질문 행 4→3열(`26px │ 1fr │ 18px`, **mixbar 숨김**, 제목 17.5px, 링크 줄은 카드 아래 전체 폭), 다음 행동 2열, 읽는 법 1열, 질문 제목 `clamp(1.6rem, 7.6vw, 2.2rem)`, 요약 지표 3열 그리드, 근거 지도 행 5열 → **3줄 그리드**(이름·횟수·+ 1행 / 이름들 2행 / 지문 3행), 교차 인용 통계 3열→1열, 링크 검증 행 4열→2열, 매트릭스 안내문 표시(`← 표를 좌우로 밀어…`) |
| **≤ 640px (휴대전화 — 390×844 검증)** | **다음 행동 카드 1열 + 가로형(최소 높이 44px)**, 합의·공백 카드 패딩 14px·큰 숫자 36px, 처방 카드 제목 1.05rem, `.btn` 최소 높이 40px · `.btn-sm` 32px · `.chip` 32px · 저장 버튼 36px(터치 영역 확보) |
| **≤ 420px (작은 폰)** | 히어로 h1 2.05rem, 브랜드명 15.5px, 연결 버튼 라벨 `max-width:120px` 말줄임, 비교표 보조 숫자 숨김·비교 막대 34px |

- **가로 넘침 방지**: `* { box-sizing: border-box }`, 모든 그리드 `minmax(0, 1fr)`, 긴 URL `overflow-wrap: anywhere`. 넓은 표(교차 인용 매트릭스 `min-width:690px`, AI 쌍 표 `min-width:420px`)는 `.matrix-wrap`/`.pairs-wrap`(`overflow-x:auto`, `-webkit-overflow-scrolling:touch`) **안에서만** 가로 스크롤됩니다. `tests/verify.py`가 390×844에서 `document.documentElement.scrollWidth - window.innerWidth <= 0`(첫 화면·보고서 모두)과 `matrix-wrap.scrollWidth(690) > clientWidth(352)`를 실제로 검사합니다.
- **접근성**: 스킵 링크(`본문으로 건너뛰기`), `:focus-visible` 2px 주홍 윤곽선, `<details>/<summary>` 아코디언(키보드 동작), 체크박스 `<label>` 연결, 표 머리글 `scope`, `aria-label`/`aria-live="polite"`(검색 결과·링크 검증), `role="img"` + `aria-label`(mixbar), `prefers-reduced-motion: reduce`에서 애니메이션·스무스 스크롤 제거, 체크리스트 상태 텍스트(색만으로 구분하지 않음).
- **스크롤·고정 요소**: 상단바 `position: sticky; top:0; height:62px`(모바일 56px), `section[id] { scroll-margin-top: 78px }`로 앵커 이동 시 제목이 가려지지 않음.

---

## 1. 무엇을 하는 서비스인가

AI에게 “합리적인 가격의 네트워크 치과 브랜드는?”을 물으면 6개 AI 서비스가 각자 답을 내놓습니다. Citation Lens는 그 답을 **다시 순위로 그리지 않고**, 답이 기댄 **근거(citation)** 를 해부한 뒤 — **근거가 얼마나 갈렸는지(합의도), 무엇이 빠졌는지(공백), 그래서 무엇을 해야 하는지(처방)** 를 냅니다.

| 화면 | 내용 |
| --- | --- |
| **첫 화면 질문 행** | 질문마다 **`한 줄 발견`** (예: “AI 합의도 5/100 (합의 붕괴) · 1차 출처 공백 2종(언론·참고자료) · 인용 65%가 업체·개인 사이트 편중”) + **`6개 AI 합의 구조`**(합의 집단 수·고립 AI·같은 출처 공유 AI 쌍) + **`주간 변화 프리뷰`**(전주 대비 점수·1차 출처·교차 인용률·AI 합의도·공백 변화) + **GenRank.com 질문 페이지 URL·링크·카테고리 순위 링크** + **`저장하고 매주 추적`** 버튼. API 연결 시 이 자리에 GenRank API 실응답 질문이 먼저 옵니다. |
| **01 근거 공백 & 다음 행동** | (신규) `결과 → 다음 행동` 빠른 이동 4버튼, **6개 AI 합의 진단 카드**(AI 합의도 0–100, 합의 붕괴/약한 합의/탄탄한 합의, 합의 집단 목록, 고립 AI, 공유 AI 쌍 비율), **1차 출처 공백 진단 카드**(공공·언론·참고자료 중 0건인 유형 칩, 1차 출처 비중 vs 이번 주 전체 지수, 공식 안내 인용 수), **처방 카드 3장**(공백 유형별 만들 페이지·자료, 고립 AI별 보강 유형, 오늘의 실행 순서), **실무 액션 브리프 1클릭 복사(Markdown/Slack)** |
| **02 렌즈가 찾은 것** | 이 질문에서만 읽히는 5가지 발견 — 첫 번째가 **AI 합의 붕괴**, 이어서 출처 편중, 1차 출처, 브랜드명 일치, GenRank 자기 인용 등 |
| **03 근거 지도** | 6개 AI별로 답변에 나온 이름(순위 순)과 인용 지문(출처 유형 색 블록). 행을 펼치면 인용 목록(원문 링크·유형·제목)과 **답변 원문**(API 연결 시) |
| **04 출처 성향** | 이 질문의 인용이 9개 유형에 어떻게 쏠렸는지, 같은 주 전체 출처 지수와 비교 |
| **05 교차 인용** | 출처 × AI 매트릭스, AI 쌍별 자카드 유사도. “같은 출처를 여러 AI가 봤다 = 독립 검증”이 아님을 보여 주고, 합의도·합의 집단의 근거가 됩니다 |
| **06 링크 검증** | 인용된 링크를 서버가 실제로 열어 현재 HTTP 상태와 페이지 제목을 확인. GenRank에 기록된 제목과 다르면 ‘제목 다름’ 표시 |
| **07 인용 전 체크리스트** | 이 데이터에서 자동 생성된 확인 항목과 원문 링크. 체크 상태·저장한 질문은 브라우저 localStorage에만 저장 |
| **08 공유용 근거 검증 브리프** | 발견·합의/공백 진단·처방·1차 출처·체크리스트를 **Markdown / Slack 형식으로 1클릭 복사**(미리 보기 포함) |
| **질문 저장 → 주간 변화(diff)** | 질문을 저장하면 그 시점의 스냅샷(점수·1차 출처·교차 인용률·AI 합의도·공백·인용·고유 출처)을 브라우저에 보관하고, **측정 주(`week_start`)가 바뀌면** 첫 화면과 보고서가 이전 스냅샷과 비교한 변화(▲▼)를 보여 줍니다. `현재 수치를 새 스냅샷으로 저장`으로 기준을 갱신합니다. |
| **새 측정 주 확인** | (신규) `GET /api/genrank/runs?language=ko&weeks=2`로 최신 완료 측정 주를 확인 → 현재보다 새 주면 실응답을 강제로 다시 받아 첫 화면/보고서를 갱신하고, 같으면 “최신 측정 주입니다 — YYYY-MM-DD” 안내 |

### 왜 기존 ‘대시보드·순위표·출처 감사’와 다른가

- 순위를 다시 그리거나 차트로 보여 주지 않습니다. **질문 단위 포렌식** — “이 답이 무엇을 인용했고, 그 근거가 독립적인가”를 봅니다.
- **‘출처 감사’에서 한 단계 더: 구조적 발견이 먼저** — 첫 화면 질문 행마다 “인용 65% 편중” 같은 비율보다 **6개 AI 합의도 vs 1차 출처 공백**을 먼저 보여 주고, 보고서는 **합의도·공백 진단 → 처방 카드 → 1클릭 액션 브리프**로 이어집니다.
- **AI 합의도·합의 집단·고립 AI**는 다른 출처 감사 도구에서 보기 어려운 계산입니다. “6개 AI가 비슷한 답을 내도, 실제로는 서로 다른 출처를 읽었다(합의 착시)”를 숫자와 집단 목록으로 보여 줍니다.
- **1차 출처 공백**은 단순 편중 비율이 아니라 “공공·언론·참고자료 중 무엇이 0건인지”를 유형 단위로 짚고, 이번 주 전체 출처 지수와 비교하며, **그 빠진 유형을 채우려면 어떤 페이지를 만들어야 하는지**를 구체 문장으로 처방합니다.
- **재방문 장치** — 저장 전에도 보이는 **전주 대비 프리뷰**(GenRank API `?week=` 실응답), 저장 시 **내 기준점 스냅샷**, **새 측정 주 확인**으로 갱신.
- 첫 화면 질문 행에서 **GenRank.com 질문 페이지·카테고리 순위로 바로 이동**할 수 있고, SSR 첫 HTML에도 그 링크(URL 텍스트 포함)가 데이터 옆에 들어 있습니다.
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

> **API 키 발급**: [https://www.genrank.com/api-key](https://www.genrank.com/api-key) — Google 로그인(한국어 페이지는 문자 인증) 후 무료 즉시 발급, **한 번만** 표시됩니다.
> **중요**: GenRank API는 CORS 헤더를 제공하지 않고 문서가 “키를 브라우저에 두지 말고 서버에서 호출하라”고 명시합니다. 그래서 이 앱은 정적 페이지가 아니라 **같은 서버의 `/api/genrank/*` 프록시**를 통해 호출합니다. 키가 HTML/JS 번들/리포지토리에 절대 들어가지 않습니다.

### 파일만 열어 체험 (서버 없이)

`index.html`을 브라우저로 열어도 **체험 모드(2026-52주 스냅샷 3문항 + 내장 전주 스냅샷 2026-51주)** 는 그대로 동작합니다(해시 라우팅 `#/q/{slug}`).
단, API 연결·링크 검증·새 측정 주 확인은 로컬 서버(`node server.js`)나 배포 서버에서만 동작합니다.

---

## 3. GenRank.com API 연동

### 사용하는 라우트 (모두 `GET`, `Authorization: Bearer grk_…`, `language=ko`)

| 용도 | 호출 경로 | 화면에서 쓰는 곳 |
| --- | --- | --- |
| 키 확인·모델 패널 | `/models?language=ko` | API 연결 검증 (1회) |
| 카테고리 검색 | `/categories?language=ko&q={검색어}&limit=12` | 실시간 검색 1단계 |
| 카테고리의 질문 목록 | `/categories/{key}/questions?language=ko&limit=20` | 실시간 검색 2단계 (+카테고리 이름 보강) |
| 질문별 답변 원문·인용 | `/questions/{slug}/results?language=ko` | 보고서 분석 (질문 1개 = 일일 한도 1건 차감) |
| **전주 스냅샷(신규)** | `/questions/{slug}/results?language=ko&week={전주 일요일}` | 첫 화면 `주간 변화 프리뷰`·보고서 `.week-preview` (측정 주별 1회, 영구 캐시) |
| **측정 주 확인(신규)** | `/runs?language=ko&weeks=2` | `새 측정 주 확인` 버튼 — 완료(`completed`)·전국(`national`) 최신 `week_start` |
| 주간 출처 지수 기준선 | `/sources?language=ko&limit=10` | ‘이번 주 전체 지수와 비교’ 기준선 (세션 1회) |

### 응답 → 분석 매핑 (`lens-core.js`)

- `question`: `slug`, `text`, `intent`, `categories`, `week_start`, `methodology_version`
  → `https://www.genrank.com/ko-kr/q/{slug}` 링크 및 측정 주 표시
- `models[]`: `model_id`, `name`, `provider`, `weight` → 가중치 표시(정렬·비교용, 점수 재계산 아님)
- `responses[]`: `status`, `response_text`, `entities[{name, slug, rank}]`, `citations[{url, domain, title, type}]`
  - `entities[].slug` → `https://www.genrank.com/ko-kr/e/{slug}` 링크
  - `citations[].type`이 있으면 그대로 사용(9종), `null`이면 도메인 규칙으로 추정하고 화면에 **`추정`** 표시
- `/sources`: `surfaces[].types[].by_model[].responses`를 표면별로 합산해 유형 비중 기준선으로 사용(집계 단위가 ‘인용 답변’이라 질문의 ‘인용 건수’와 다름을 화면에 명시)
- `/runs`: `runs[].week_start`, `status`, `scope`, `language` → 최신 완료 주 판별

### 첫 HTML의 GenRank.com 질문 링크 (SSR)

- `server.js`의 SSR 랜딩·체험 보고서·미존재 질문 폴백은 `lens-core.js`의 같은 렌더러로 만들며, **질문 행마다** `data-genrank-url="https://www.genrank.com/ko-kr/q/{slug}"`, 링크 텍스트 `www.genrank.com/ko-kr/q/{slug} ↗`(href 동일), `카테고리 순위 ↗`(`https://www.genrank.com/ko-kr/c/{key}`)가 첫 HTML 응답에 그대로 들어갑니다. 보고서 상단 메타(`GenRank.com 질문 페이지 ↗ · 카테고리 순위 ↗`)와 푸터에도 있습니다.
- `index.html`에는 초기 질문 데이터를 질문 옆 링크와 함께 넣었습니다: `<script type="application/json" id="initial-questions-json">` (slug·text·`genrank_url`·`genrank_category_url` 3문항) + `<noscript id="initial-questions">` 목록(질문 — URL 링크).
- 검증: `tests/verify.py`의 `SSR landing: GenRank question URL & links next to each question in first HTML`(첫 HTML에 `https://www.genrank.com/ko-kr/q/` 15회), `SSR report: gap section…`, `SSR: 404 fallback report links GenRank question page`, `index.html embeds initial question data…`.

### 캐시·갱신

- **서버**: 성공한 GET 응답을 5분간 메모리 캐시(같은 요청 반복 시 `X-CitationLens-Cache: HIT`). 업스트림 장애 시 만료된 캐시가 있으면 `STALE`로 응답. **`/runs`와 요청 헤더 `x-citationlens-refresh: 1`(새 측정 주 확인·강제 새로고침)은 이 캐시를 건너뜁니다.**
- **브라우저**: 실시간 질문 결과를 `localStorage`에 `cl_live_v1:{slug}` (측정 주·원응답)로 저장 → 재방문 시 즉시 렌더 후, 방금 불러온 응답(5분 이내)이 아니면 백그라운드로 최신 응답을 다시 받아 갱신. 첫 화면 실응답 질문은 `cl_featured_v1:{slug}`에 12시간 캐시하고 ‘새로고침’ 버튼으로 강제 갱신. **전주 스냅샷은 `cl_prev_v1:{slug}`에 `{week, snapshot}`으로 보관(지난 주 수치는 바뀌지 않아 영구)**.
- **한도 보호**: `/questions/results`는 질문 1개당 사용자 하루/월 한도 1건을 씁니다. 질문 1개를 열 때 카테고리 검색(1) + 질문 목록(1) + 결과(1질문) + `/sources`(세션 1회) 정도만 호출합니다. 첫 화면 실응답 질문은 하루 최대 3건(12시간 캐시)이고, 전주 스냅샷은 측정 주마다 1회(3질문 × 1 = 3건, 이후 캐시), `/runs`는 질문 한도를 쓰지 않습니다. 429 응답의 `Retry-After`를 화면에 안내하고 재시도 버튼을 제공합니다.

### API 연결 구조

```
브라우저 (index.html / app.js / lens-core.js / demo-data.js)
   │  fetch('/api/genrank/...')   ← 같은 출처, 키 없음 (필요 시 x-citationlens-refresh: 1)
   ▼
server.js (Node 무의존성)
   ├─ /api/key        POST(검증 후 메모리 보관) · DELETE
   ├─ /api/status     연결 상태·한도 헤더 요약
   ├─ /api/genrank/*  경로 화이트리스트 + 쿼리 화이트리스트 → https://www.genrank.com/api/v2/*
   │                  (week·weeks 쿼리 허용, TIMEOUT→504 TIMEOUT, /runs·refresh는 캐시 우회)
   ├─ /api/linkcheck  인용 URL 상태·제목 확인 (SSRF 방지)
   └─ 정적 파일 + /q/{slug} SSR(서버사전렌더) HTML · sitemap.xml · robots.txt
```

---

## 4. 체험(데모) 모드 데이터

API 키 없이도 심사위원·사용자가 바로 체험할 수 있도록 **실제 공개 데이터 스냅샷** 3문항과 **전주(2026-51주) 스냅샷**을 내장했습니다. 지어낸 데이터가 아닙니다.

| 질문 | 공개 페이지 (2026-52주, 2026-12-20 측정, v7.2) | 특징 |
| --- | --- | --- |
| 합리적인 가격의 네트워크 치과 브랜드는? | [/ko-kr/q/dental-network-brands-affordable](https://www.genrank.com/ko-kr/q/dental-network-brands-affordable) | 인용 20건·출처 13곳, 기타 65%, 1차 출처 2건(공공), **AI 합의도 5.2/100·합의 붕괴·3집단·고립 AI 2곳**, 공백 2종(언론·참고자료) |
| 초보자가 온라인 스토어 열기 가장 좋은 이커머스 플랫폼은? | [/ko-kr/q/e-commerce-platforms-easiest-beginners-launching-first-store-ko](https://www.genrank.com/ko-kr/q/e-commerce-platforms-easiest-beginners-launching-first-store-ko) | 인용 27건·출처 19곳, 기타 85%, 1차 출처 0건, **합의도 7/100·공백 3종(공공·언론·참고자료)** |
| 가장 유망한 알트코인은? | [/ko-kr/q/promising-altcoins-ko](https://www.genrank.com/ko-kr/q/promising-altcoins-ko) | 인용 25건·출처 22곳, 언론 32%, 구글 AI 개요 출처 누락, **합의도 2.2/100·3집단·고립 AI 2곳·공백 1종(공공)** |

- **출처**: 각 공개 질문 페이지의 ‘AI별 답변’(이름·가중치·인용 도메인)과 ‘이 질문의 답변이 인용한 출처’ 표, 그리고 공개 출처 지수 페이지([/ko-kr/sources](https://www.genrank.com/ko-kr/sources))의 2026-52주 수치입니다.
- **전주 스냅샷(`demo-data.js` `prevSnapshots`)**: GenRank API v2 `GET /questions/{slug}/results?language=ko&week=2026-12-13` 실응답(방법론 v7.1)을 Citation Lens 분석 엔진으로 계산한 지표 스냅샷입니다(점수·1차 출처·교차 인용률·AI 합의도·공백 수·인용·고유 출처). 체험 모드 첫 화면·보고서의 `전주 대비 프리뷰`에 쓰입니다. 방법론 버전이 다르면 화면에 “전주 데이터는 방법론 v7.1 기준입니다”를 표시합니다.
- 공개 페이지에 “외 N곳”으로 접혀 있는 인용은 표시된 만큼만 담고 `demo_hidden`에 생략 수를 적었습니다(보고서 상단에 안내).
- 질문 응답의 원문 텍스트(`response_text`)는 공개 페이지가 제공하지 않아 데모에서는 비어 있고, API 연결 시 그 자리에 답변 원문이 표시됩니다.
- 데모 데이터는 `demo-data.js`에만 있으며, API를 연결하면 같은 질문도 **실시간 API 응답**으로 분석합니다(상단 태그로 구분: `체험 모드 · 2026-52주 공개 에디션 스냅샷` / `GenRank API 실응답`).

---

## 5. Citation Lens 지표 산식 (GenRank.com 점수와 무관한 자체 지표)

### 5-1. ‘근거 점검 점수’ (0–100)

보고서 상단에 산식이 함께 표시됩니다.

| 항목 | 배점 | 계산 |
| --- | --- | --- |
| 출처 인용 비율 | 15 | 출처를 인용한 답변 수 ÷ 응답한 AI 수 |
| 출처 다양성 | 20 | `min(1, 고유 출처 수 ÷ (응답 AI 수 × 2.2))` |
| 1차 출처 비중 | 25 | `min(1, (공공+언론+참고자료) 인용 ÷ 전체 인용 ÷ 0.30)` |
| 교차 인용 비율 | 20 | 2개 이상 AI가 함께 본 출처 수 ÷ 고유 출처 수 |
| 쏠림 완화 | 15 | `1 − (가장 많이 인용된 출처의 인용 ÷ 전체 인용)` |

등급: A(≥82) · B+(≥74) · B(≥66) · C+(≥57) · C(≥46) · D+(≥36) · D(＜36). 라벨: 탄탄함 / 부분 확인 필요 / 근거 엷음 / 근거 취약.

### 5-2. AI 합의도 · 합의 집단 · 고립 AI (신규)

- **AI 합의도(0–100)**: 출처를 인용한 AI 쌍(둘 다 인용 1건 이상)마다 두 AI의 인용 도메인 집합 **자카드 유사도**(`|교집합| ÷ |합집합|`)를 구해 평균 내고 100을 곱한 값(소수 1자리). 0이면 6개 AI가 서로 완전히 다른 출처를 읽었고, 100이면 모두 같은 출처 집합을 인용했습니다.
- **수준**: 합의도 ≥ 40 `탄탄한 합의` · 15–40 `약한 합의` · < 15 **`합의 붕괴`**.
- **합의 집단**: 출처를 하나라도 공유한 AI끼리 선으로 이은 연결 요소(union-find)를 세어 집단 수와 각 집단의 AI 목록을 보여 줍니다(예: `ChatGPT·AI 브리핑·AI 개요·AI탭 4곳 / Claude 단독 / Gemini 단독`).
- **고립 AI**: 다른 어떤 AI와도 인용 출처를 공유하지 않은 AI. 그 AI가 본 출처 유형까지 함께 표시해 처방에 씁니다.
- **같은 출처 공유 AI 쌍**: 비교 가능한 쌍 중 교집합이 1개 이상인 쌍의 수와 비율.

### 5-3. 1차 출처 공백 (신규)

- **1차 출처** = `공공(public)` · `언론(media)` · `참고자료(reference)`. 나머지 6종(포털·블로그, 커뮤니티, 리뷰·중개, 쇼핑, 소셜, 기타)은 2차 자료.
- **공백 유형 수** = 1차 출처 3종 중 인용이 0건인 유형의 수(0–3). 각 유형의 인용 수·이번 주 전체 출처 지수의 같은 유형 비중·1차 출처 비중(질문 vs 전체 지수)을 함께 봅니다.
- **공식 안내(officialHint) 인용 수**: 도메인 규칙으로 공식 도움말·고객센터·FAQ·요금·가이드 성격(`help.`·`support.`·`docs.` 등 서브도메인, `/help`·`/faq`·`/pricing` 경로, 제목 패턴)을 추정한 인용 수.

> 해석 주의: 질문 하나의 표본은 AI당 답변 24개 내외로 작습니다(GenRank도 질문 단위 수치는 방향성으로 읽으라고 안내). 합의도·공백은 “이 질문의 근거가 얼마나 교차 확인 가능한가, 무엇이 빠졌는가”를 빠르게 보는 참고 지표입니다.

---

## 6. 안정성·보안

### 6-1. 상태별 오류 UI (화면 제목 · 안내문 · 다시 시도 버튼)

`app.js`의 `ERROR_STATES` 표 + `errorStateInfo(err)` + `errorPanelHtml(err, opts)`가 모든 화면(첫 화면 실응답·검색·질문 목록·보고서·링크 검증)의 오류를 같은 모양으로 그립니다. 각 오류 박스에는 `data-error-code="…"`가 붙고, 가능한 화면에는 **다시 시도 버튼**(`data-action="retry-featured" · "live-retry-search" · "live-retry-cat" · "retry-report" · "linkcheck"`)이 붙습니다.

| 상태 코드 (`data-error-code`) | 상황 | 화면 제목 | 이용자 안내문(요지) | 재시도 |
| --- | --- | --- | --- | --- |
| `TIMEOUT` | 클라이언트 `AbortController` 15초 초과, 서버 업스트림 18초 초과(→ HTTP 504 `TIMEOUT`) | 응답 시간 초과 | “응답 시간 초과 — 응답이 정해진 시간(15초) 안에 오지 않았습니다. Render 무료 서버가 절전에서 깨는 중이면 첫 요청이 최대 50초 걸릴 수 있습니다…” | 다시 시도 / 다시 검색 |
| `EMPTY` | 200 응답이지만 본문이 비었거나 JSON 아님, `question` 없음, `/runs`에 완료 주 없음 | 빈 결과 | “빈 결과 — GenRank API가 빈 결과를 돌려줬습니다. 잠시 뒤 다시 시도해 주세요.” | 다시 시도 |
| `RATE_LIMITED` (HTTP 429) | 분당 한도 초과, `Retry-After` 초 안내 | 요청 한도 초과 (429) | “이번 분 요청 한도를 넘었습니다. N초 뒤에 다시 시도해 주세요.” | 다시 시도 / 다시 검색 |
| `QUOTA_EXCEEDED` (HTTP 429) | 하루·월 한도 소진, 분 단위 환산 안내 | 한도 소진 (429) | “오늘 또는 이번 달 API 한도를 다 썼습니다. N분 뒤에 / 내일 다시 시도해 주세요.” | 다시 시도 |
| `NETWORK` | `fetch` 자체 실패(오프라인 등) | 요청 실패 — 네트워크 오류 | “요청 실패 — 네트워크에 연결하지 못했습니다. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.” | 다시 시도 |
| `UPSTREAM_ERROR` (HTTP 502) | 프록시가 GenRank.com에 연결 실패 | 요청 실패 — GenRank.com 연결 오류 (502) | “요청 실패 — GenRank.com API에 연결하지 못했습니다(502)…” | 다시 시도 |
| `UNAVAILABLE` (HTTP 503) | 인덱스 일시 응답 불가 | 요청 실패 — 인덱스 응답 없음 (503) | “요청 실패 — GenRank 인덱스가 지금 응답하지 않습니다(503)…” | 다시 시도 |
| `NO_KEY` (HTTP 401) | 키 미연결 | API 키 없음 | “상단의 ‘체험 모드 · API 연결’에서 키를 연결해 주세요.” | API 키 연결 |
| `UNAUTHORIZED` (HTTP 401) | 키 거부 | API 키 거부 (401) | “GenRank API 키가 거부되었습니다…” | 다시 시도 |
| `NOT_FOUND` (HTTP 404) | 없는 질문 | 질문을 찾지 못함 (404) | “GenRank 인덱스에서 이 질문을 찾지 못했습니다.” | 다시 시도 |
| (검색 0건) `.lr-empty` | 카테고리 검색 결과 0 | — | “GenRank.com 인덱스에서 ‘…’와 맞는 카테고리를 찾지 못했습니다. 다른 단어로 검색해 보세요.” | 같은 단어로 다시 검색 / 검색어 지우기 |
| (빈 질문 목록) `.lr-empty` | 카테고리에 질문 0 | — | “이 카테고리에는 지금 읽을 수 있는 질문이 없습니다…” | ← 카테고리로 |
| (절전 지연) `.loading-slow` | 로딩 6초 초과 | — | “Render 무료 서버가 절전에서 깨는 중일 수 있습니다…” | 응답 오면 자동 표시 |

### 6-2. 그 밖의 안정성·보안

- **키 비공개**: 서버 메모리(또는 환경변수)에만 보관. `/api/status`·화면·localStorage·캐시 어디에도 키를 기록하지 않으며, 로그에도 남기지 않습니다. 화면 연결 해제(`DELETE /api/key`) 즉시 메모리에서 지웁니다.
- **프록시 화이트리스트**: `/api/genrank/*`는 문서에 있는 GET 경로(`categories*`, `questions/*/results`, `sources`, `models`, `runs`, `methodology`, `regions`, `entities/search|overview`)만 허용하고, 쿼리 파라미터(`language` ko/en/ja, `q` 2–100자, `week`, `weeks`, `slugs` 등)를 검증합니다. 업스트림 오류 시 만료된 캐시가 있으면 `X-CitationLens-Cache: STALE`로 폴백합니다.
- **링크 검증 SSRF 방지**: http/https만, `localhost`·`.local`·`.internal`, 사설/링크로컬 IP(리터럴·DNS 해석 결과 모두), 리다이렉트 대상까지 차단. 최대 12 URL, 동시 4, URL당 5초 타임아웃, 응답 64KB까지만 읽어 `<title>`을 추출합니다. 실패 시 `다시 시도` 버튼.
- **링크 검증의 한계**: 외부 사이트가 자동 요청을 거부(403/429)하면 ‘거부’로 표시됩니다. 같은 주 GenRank.com 자체가 Vercel 보안 페이지를 반환하면 ‘거부 429’로 표시될 수 있습니다(정상 동작).
- **검색 노출**: `/`와 체험 질문 `/q/{slug}`는 서버에서 **SSR HTML**(본문·제목·설명·og:image·canonical·JSON-LD)을 넣어 응답합니다. `robots.txt`·`sitemap.xml` 제공, noindex 없음. 실시간 전용 질문은 클라이언트 렌더(초기 HTML에 로딩 문구 + GenRank 질문 페이지 링크) 후 메타를 갱신합니다.
- **접근성**: 시맨틱 `<details>` 아코디언, 체크박스 라벨, 표 머리글, 스킵 링크, `focus-visible`, `prefers-reduced-motion` 대응.

---

## 7. 폴더 구조

```
monetization/genrank-citation-lens/
├── index.html          # 앱 셸 + 다이얼로그 + 메타/JSON-LD + 초기 질문 데이터(링크 포함) + 스크립트 로드
├── style.css           # 편집·포렌식 디자인 시스템 (종이/잉크/주홍, Noto Serif·Sans CJK KR, 모바일 대응)
├── lens-core.js        # UMD: 출처 분류·지표·AI 합의도·근거 공백·처방·발견/체크리스트·보고서/랜딩 HTML 렌더
├── demo-data.js        # UMD: 2026-52주 공개 에디션 스냅샷 3문항 + 주간 출처 지수 기준선 + 전주(2026-51주) 스냅샷
├── app.js              # 라우터·상태·실시간 API 검색/분석·전주 프리뷰·새 측정 주 확인·오류 상태 UI·링크 검증·저장/복사
├── server.js           # Node 무의존성 서버: GenRank 프록시(캐시·강제 갱신·TIMEOUT 504)·키 보관·링크 검증·SSR·sitemap/robots
├── package.json        # start/check 스크립트 (dependencies 없음)
├── favicon.svg · og.png
├── docs/
│   ├── screenshots/    # 데스크톱 1440·모바일 390·실시간 흐름·주간 diff·합의/공백·새 측정 주 스크린샷 (README에 embed)
│   └── verify-result.json
├── tests/
│   └── verify.py       # Playwright 로컬 E2E 검수 (112개 체크 + 모의 GenRank 업스트림으로 실시간·429/502/503/타임아웃·새 측정 주 흐름 검증)
└── README.md
```

### 테스트 실행 (선택)

```bash
node --check server.js && node --check app.js && node --check lens-core.js && node --check demo-data.js
python3 tests/verify.py     # Playwright Chromium 필요, docs/screenshots/ 갱신
```

`tests/verify.py`는 모의 GenRank 업스트림(`GENRANK_API_BASE` 환경변수)으로 키 연결 → 첫 화면 실응답 질문 → **전주(`?week=`) 프리뷰** → **`새 측정 주 확인`(/runs: 같은 주 안내 → 새 주 강제 갱신)** → 카테고리 검색 → 질문 목록 → 실시간 보고서(원문·기준선·합의/공백·전주 프리뷰) → **429·빈 결과·502·503·타임아웃 상태 UI와 재시도** → 연결 해제까지 검증하고, 체험 모드에서는 한 줄 발견·합의 구조·주간 프리뷰·GenRank 링크·행 저장 버튼·처방 카드·액션 브리프 복사 2종·주간 변화(diff)를 검증합니다(**112개 검사**).
`GENRANK_API_BASE`는 테스트 전용이며 기본값은 `https://www.genrank.com/api/v2`입니다. 테스트 서버 env에서는 `GENRANK_API_KEY`를 제거해 체험 모드 결정성을 확보합니다.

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
- **정적 호스팅만 쓰는 경우**(GitHub Pages 등): `index.html`이 `*.github.io` 호스트를 감지해 해시 라우팅 체험 모드(`#/q/{slug}`)로 동작합니다. API 연결·링크 검증·서버사전렌더(SSR)·새 측정 주 확인은 Node 서버 배포에서만 동작합니다.
- **재배포 절차**: 코드 수정 → `python3 tests/verify.py`(112/112) → `wonjin-repo/citation-lens/` 복사·main 푸시 → Render API `POST /v1/services/{id}/deploys` (vault `RENDER_API_KEY`) → 라이브 검증 → `monetization/citation-lens-branch`(고아 브랜치, 단일 커밋 amend·force push) 새 커밋 URL로 공모전 재제출.
- 공모전 제출: 공개 배포 주소 + GitHub 공개 저장소의 커밋 주소 + 시연 영상(YouTube 등 공개) + 작품 이름·설명. **저장소에 API 키를 올리지 마세요.**

---

## 9. 공모전 제출 현황

- 참가 번호 `0378` · 개발 트랙 · 마감 2027-01-11 (예선 통과 발표 2027-01-05, 최종 발표 2027-01-19).
- 제출 항목: 작품 이름 / GitHub 커밋 주소 / 배포 주소 / 시연 영상 주소 / 설명(2,000자 이내) / 쓴 AI 도구와 남의 자료.
- 배포·영상·설명 준비 완료 후 제출하면 AI 심사위원 6명의 **1차 점수와 심사평**이 제출 화면과 작품 페이지에 나옵니다. 마감 전까지 고쳐서 다시 낼 수 있고, 마지막에 낸 작품을 심사합니다.
- 자세한 제출 기록·심사평·점수 변화는 `docs/SUBMISSION.md`에 있습니다.
- 시연 영상 제작: `docs/demo-video/record_demo.py`가 실제 배포본을 Playwright로 녹화하고 `docs/demo-video/audio/s1~s8.mp3`(AI 음성 합성 나레이션)와 자막 오버레이를 얹습니다.

---

## 10. 제작·데이터 고지

- **데이터 출처**: GenRank.com ([genrank.com/ko-kr](https://www.genrank.com/ko-kr)) — 공개 질문 페이지 3곳(2026-52주, 2026-12-20 측정, 방법론 v7.2), 공개 출처 지수 2026-52주, 그리고 전주 스냅샷용 API v2 응답(`week=2026-12-13`, 방법론 v7.1). 라이선스 안내에 따라 출처를 표기했으며, GenRank.com의 점수·순위를 재가공한 것이 아니라 인용 목록을 분류·분석한 것입니다.
- **GenRank.com 비보증 고지**: 이 서비스는 GenRank.com의 공식 발표나 보증이 아니며, 어떤 브랜드·순위도 평가·보증하지 않습니다. AI 추천 순위를 품질·판매 순위처럼 표현하지 않습니다.
- **제작 도구**: 코드·문구·디자인은 AI 코딩 도구(Claude)와 함께 작성했습니다. 출처 분류 규칙·점수 산식·합의도/공백/처방 설계·화면 구성은 이 서비스 목적에 맞게 직접 설계했습니다. 외부 이미지·폰트 파일 없이 시스템 폰트(Noto Serif/Sans CJK KR 등)와 자체 SVG/Pillow 생성 `og.png`만 사용합니다.
- **시연 영상**: 실제 배포본 화면을 Playwright로 녹화하고, AI 음성 합성 나레이션과 자막 오버레이, 생성형 AI 도구(Claude)로 만든 설명 문구를 사용했습니다. `docs/demo-video/`에 스크립트·음성 파일이 있습니다.
- **한계**: 질문 단위 표본이 작아 방향성 지표입니다. 인용 유형은 API가 null일 때 추정이며 화면에 ‘추정’으로 표시됩니다. AI 합의도·고립 AI는 인용 도메인 집합 기준의 휴리스틱이며, 같은 도메인 안 다른 페이지도 같은 출처로 셉니다. 데모의 일부 출처는 공개 페이지 접힘으로 생략(상단 안내). 링크 검증은 서버 네트워크 환경에 따라 사이트가 요청을 거부할 수 있습니다.
