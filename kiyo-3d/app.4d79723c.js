/* =====================================================================
   Kiyo 3D — App (Three.js r128 PBR renderer, modes, UI, interaction)
   ===================================================================== */
(function () {
  'use strict';
  const K = window.KiyoKit, M = K.M;
  const $ = function (id) { return document.getElementById(id); };
  const state = {
    mode: 'cluster', verIndex: 3, gen: 'lvbp', cover: true, plasma: false, explode: 0, callouts: true, autoRotate: false, selected: null,
    inspect: null, inspectHood: false
  };

  /* ---------- part info ---------- */
  const PARTS = {
    efem: { ko: 'EFEM (Equipment Front End Module)', en: '대기압 웨이퍼 반송 전면 캐비닛', role: 'FOUP에서 300mm 웨이퍼를 꺼내 정렬(Aligner) 후 로드락으로 이송하는 클린룸 전면 모듈. 상부 타공 그릴과 FFU로 하향 청정 기류를 유지한다.', specs: [['폭', '3.5 ~ 4.2 m'], ['높이', '2.75 m'], ['내부', 'ATM 로봇 + Aligner'], ['청정도', 'ISO Class 1~3']], tag: 'Cluster' },
    loadport: { ko: 'Load Port (LP1~LP4)', en: 'FOUP 도킹 스테이션', role: 'FOUP을 도킹하고 도어를 열어 웨이퍼 슬롯을 스캔하는 스테이지. 상단 LED로 투입 상태를 표시한다.', specs: [['수량', '3 (Kiyo~F) / 4 (GX)'], ['인터페이스', 'SEMI E47.1 / E84'], ['도킹', '실버 스테이지 + 키네마틱 커플링'], ['표시', '3색 LED ×4']], tag: 'EFEM' },
    foup: { ko: 'FOUP (300mm 웨이퍼 캐리어)', en: '1 Lot = 25 wafers', role: '25매 웨이퍼를 밀폐 반송하는 폴리카보네이트 캐리어. 상단 실버 캡에 핸들이 있고 전면 창으로 웨이퍼가 보인다.', specs: [['용량', '25매 = 1 Lot'], ['웨이퍼', '300 mm'], ['재질', '폴리카보네이트'], ['퍼지', 'N2 purge port']], tag: 'EFEM' },
    gui: { ko: '터치스크린 GUI · 키보드', en: 'Operator HMI Console', role: '레시피 선택과 장비 상태 모니터링용 터치스크린. 좌측 암에 장착되어 전면으로 돌출된다.', specs: [['화면', '컬러 HMI'], ['위치', 'EFEM 좌측'], ['입력', '터치 + 키보드']], tag: 'Control' },
    emo: { ko: 'EMO (비상정지)', en: 'Emergency Off — yellow box / red mushroom', role: '비상 시 즉시 RF·전원을 차단하는 머시룸 버튼. 노란 하우징으로 눈에 띄게 표시한다.', specs: [['형식', 'Mushroom push-lock'], ['위치', 'EFEM 좌측 상단'], ['회로', 'Safety relay']], tag: 'Safety' },
    loadlock: { ko: 'Load Lock A / B', en: 'V자 사선 진공 로드락 챔버 ×2', role: '대기압 EFEM과 진공 VTM 사이에서 웨이퍼를 중계하는 진공 챔버. kiyo-cx-p3.png 상단 도면처럼 두 기가 앞쪽으로 V자 사선(4-PM ±30° = 정육각 VTM의 150°/210° 면, 6-PM ±14°)으로 꺾여 EFEM 후면과 VTM 전면 게이트 밸브 사이에 빈틈 없이 맞물린다. 상단에는 회색 리드 플레이트·원형 뷰포트·리프팅 핸들·N2 벤트 밸브가 있고, 바깥쪽(EFEM 쪽) 면에 슬릿 밸브와 공압 액추에이터가 달린다.', specs: [['수량', '2기 (LL-A / LL-B)'], ['배치', 'V자 사선 (4-PM ±30° · 6-PM ±14°)'], ['압력', '대기압 ↔ 고진공'], ['재질', '가공 알루미늄 진공 챔버'], ['밸브', 'VAT 슬릿 밸브 + 공압 액추에이터']], tag: 'Cluster' },
    vtm: { ko: 'VTM (Vacuum Transfer Module)', en: '금속 진공 챔버 + 원형 로봇 리드', role: '듀얼 암 진공 로봇이 로드락과 PM 챔버 사이로 웨이퍼를 옮기는 중심 진공 챔버. 흰 페인트 통이 아니라 실제 Lam 2300처럼 가공 알루미늄/스테인리스 금속 진공 용기이며, 각 면(facet)의 두툼한 슬릿 밸브(Gate Valve) 하우징이 PM 챔버 후면과 LL 내면에 틈 없이 직결된다. 4-PM 기종(2300 Kiyo~Kiyo F)은 도면(kiyo-cx-p3.png) 그대로 정육각형(60° 간격 6면: 30°/90°/150°/210°/270°/330°) VTM으로, PM 4대가 30°/90°/270°/330° 면에 60°씩 균일 간격으로 붙고 Load Lock 2대가 150°/210° 면에 V자(±30°)로 붙는다. 6-PM Kiyo G·GX는 다면체 VTM에 포트 덕트를 덧붙여 6대를 직결한다. 상단에는 거대한 원형 로봇 리드(원형 플랜지 + 동심원 볼트 링 + 중앙 대형 투명 뷰포트/아크릴 창)가 있고, 창 아래로 Mag 7 듀얼 엔드이펙터 로봇 암과 300mm 웨이퍼 실루엣이 보인다. 리드 주변에는 N2 퍼지 매니폴드·압력 게이지 2개·리프팅 아이볼트 ×4가 있고, 하부는 강철 페데스탈과 TMP·매니폴드·포라인 프레임으로 정돈되어 있다.', specs: [['형상', '금속 진공 챔버 — 4-PM 정육각형 6면 · 6-PM GX 다면 (apothem 1.44 m)'], ['리드', '원형 로봇 리드 · 동심원 볼트 링 · 대형 뷰포트'], ['이송', 'Mag 7 듀얼 엔드이펙터 진공 로봇'], ['포트', 'LL 2면 + PM 4면(60° 등간격) / GX PM 6면 직결 게이트 밸브'], ['상부', 'N2 퍼지 매니폴드 · 압력 게이지 · 아이볼트'], ['압력', '< 10⁻⁶ Torr']], tag: 'Cluster' },
    acRack: { ko: 'AC Rack (EFEM 직결 제어 캐비닛)', en: 'EFEM-side AC distribution / control rack', role: 'kiyo-cx-p3.png 상단 도면 좌상단(EFEM 운영자 좌측면)에 EFEM과 직결로 붙는 AC 배전·제어 캐비닛. EFEM의 옆면에 밀착되어(4-PM 0.88 m 깊이 / 6-PM GX는 앞쪽 0.58 m 깊이) 붙고, 상판에는 콘솔 트레이(모니터·키보드)와 타공 통풍 그릴, 전면 도어에는 차단기 서브패널(CB1~CB8)·주 차단기 레버·상태 LED·경고 라벨·통풍 슬롯이 있으며, EFEM 벽면으로 케이블 컨디트가 이어진다.', specs: [['위치', 'EFEM 운영자 좌측(+X) 옆면 · EFEM 깊이 방향 정렬'], ['크기', '0.84 m × 0.88 m × 2.06 m (GX 0.58 m 깊이)'], ['상판', '콘솔 트레이(모니터·키보드) + 타공 통풍 그릴'], ['전면', '차단기 CB1~CB8 서브패널 · 주 차단기 · LED · 경고 라벨'], ['연결', 'EFEM 옆면 직결 + 상부 케이블 컨디트']], tag: 'Cluster' },
    cb: { ko: 'Cb (3-Stack Chamber)', en: 'Kiyo 프로세스 챔버 커버 스택', role: 'TCP 식각 챔버의 3단 적층 구조. v32에서 실물 920817(좌)·920819(우) 사진 위에 부품 위치와 앞뒤 단차를 매핑한 2D 위치 기준도(L1~L4 / R1~R5)대로 재구축했다. 1단 TCP Match는 v34에서 2단 TCP Coil 본체와 같은 폭 1.06 m·같은 뒤쪽 벽면(z −0.50 m)·깊이 0.63 m(z −0.50~0.13 m)의 풀사이즈 브러시드 스테인리스 박스로 커졌다(쿨링 팬, 리프팅 클램프, 좌·우 옆면 육각 볼트 링 + ATTENTION!/WARNING 패널, 전면 TOP HEAVY 스티커). 우측면 전면부에는 Ø0.21 m 원형 플랜지 패드 + 90° 엘보 + 상단 카라의 은색 L자형 원통 배기구(R1, 상단 2.42 m)가 서 있다. 2단 TCP Coil 상자는 중간 회색 금속 몸체(x ±0.53, z -0.50~0.10) 뒤에 폭 0.90·깊이 0.34 m의 좁은 클린룸 화이트 Bias Match 상자(L1)가 +Z로 튀어나와 서고, 뒤쪽 금속 챔버 패널과의 6 cm 어두운 목 단차가 보인다. 2단 좌측 회색 패널 중앙~뒤(z -0.46~-0.14)에는 위가 평평하고 아래가 둥근 ∪자형 CDA 히터 커버(L2), 앞(z 0.00)에는 사각 타공 그릴이 있고 커버 아래에는 작은 스테인리스 글랜드와 얇은 편조 리드선만 내려와 하네스에 합류한다(히터는 커버 안쪽에 내장, v33). 3단은 후면 바디(x -0.40~0.49)와 폭 0.98 m의 전면 EMO 박스(z 0.10~0.532)로 나뉘어 좌측에 열린 리세스(x -0.53~-0.40, z -0.50~0.10, y 0.95~1.53)가 생겼고, 그 안쪽 벽에 KF-25/KF-50 진공 플랜지 2개 + 압력 게이지 2개 + 블루/실버 레귤레이터 + 솔레노이드 매니폴드 + 정션박스 + 스테인리스 로드 + S/U자 배선 다발(L3)이 집중된다. 3단 좌측 전면 박스에는 세로 게이지 슬롯, 전면 커버에는 미세 타공 패널·어두운 관측창·EMO·Lam 로고가 있다. 좌측 하부 타공 인클로저(L4)는 v34에서 흰 바닥 캐스터 프레임 위에 단단히 얹혀 상단 캡이 3단 전면 박스 밑면에 맞닿도록 높이 0.75 m(y 0.12~0.87 m)로 올라갔고, 좌측면 3열(타공|세로 슬롯+CB 라벨|타공, 어두운 배킹으로 홀 대비 강화)과 상단 3버튼(녹/백/흑) 컨트롤 캡을 갖는다. 우측은 리프트 레일 전체(R2)가 우측면 중앙이 아니라 가장 앞쪽(+Z) 모서리로 이동했다 — 가이드 채널(z 0.52~0.60) + 폴리싱 사각 마스트(z 0.61~0.68, 상단 2.91 m) + 드라이브 박스·세로 폴리싱 실린더(y 1.89~2.23) + 2단 흰 타공 하부 리프트 컬럼(x 0.485~0.725, z 0.30~0.72). 그 뒤쪽(-Z)으로 2단 우측 회색 패널의 ∪자형 CDA 히터 커버(z -0.26~0.06)와 경고 라벨, 3단 우측면의 경사 센서 하우징·수평 알루미늄 선반 브래킷(R3)과 후면-상단의 두꺼운 검은 슬롯 포트 베젤이 그대로 노출된다. 레일 백플레이트 뒤에는 녹색 인터록 PCB·실린더형 어큐뮬레이터·슬라이드 캐리지(R4)가 붙고, 하부 우측(R5)에는 v34에서 흰 2단 타공 섀시/스위치 박스(y 0.10~0.89 m)와 바닥 캐스터 프레임(흰 모서리 블록·수평 조절좌·스위블 캐스터 ×4)이 서고, 그 위·옆으로 17가닥 U자 케이블 번들·굵은 회색 주름 호스·검은/회색 주름 호스·밸브 매니폴드·구리 배관 루프·정션박스가 빽빽하게 걸린다. 하부는 앞이 뚫린 오픈 프레임(VAT TGV·TMP·포라인)과 전면 바닥 L자형 GEN Cover로 구성된다.', specs: [['구성', '브러시드 스틸 1.06 m TCP Match + 좁아진 화이트 Bias Match 돌출 박스 + 브러시드 스틸 Cb 하단 커버 + 오픈 프레임'], ['1단 (R1)', '브러시드 스테인리스 TCP Match · 쿨링 팬 · 리프팅 클램프 · 좌측 ATTENTION! 패널 · 우측면 은색 L자 원통 배기구(플랜지 패드+엘보+카라)'], ['2단 (L1·L2 / R3)', '폭 0.90·깊이 0.34 m Bias Match 상자(+Z 돌출, 6 cm 목 단차) · 화이트 도어 · 좌 ∪자형 CDA 히터 커버(내장 히터)+타공 그릴+하단 글랜드 / 우 ∪자형 CDA 히터 커버+경고 라벨'], ['3단 (L3 / R3)', '전면 EMO 박스(z 0.10~0.532, 게이지 슬롯·관측창·EMO) + 좁아진 후면 바디 → 좌측 열린 리세스에 KF 플랜지×2·게이지×2·레귤레이터·매니폴드·정션박스·배선(0.72배 스케일 제거) / 우측 경사 센서 하우징·수평 선반 브래킷·검은 슬롯 포트 베젤'], ['하부 (L4 / R5)', 'VAT TGV · TMP · 포라인 · GEN Cover · 좌 3열 타공 인클로저(0.175×0.465×0.75 m, 캐스터 프레임 위)+3버튼 캡 / 우 흰 2단 타공 섀시·스위치 박스 + 스위블 캐스터 + 17가닥 U자 하네스·주름 호스·밸브 매니폴드·구리 루프']], tag: 'Cb' },
    tcpMatch: { ko: 'TCP Match', en: 'Top RF Match Network — 1.06 m 풀사이즈 브러시드 스테인리스 박스', role: 'TCP 소스 RF의 임피던스를 자동 정합하는 최상단 매처. v34에서 실물 920817(좌)·920819(우)처럼 2단 TCP Coil 본체와 같은 폭(x ±0.53 m)·같은 뒤쪽 벽면(z −0.50 m)으로 수직 일직선 정렬되는 풀사이즈 브러시드 스테인리스 판금 상자로 재구축했다(앞면 z 0.13 m — 2단 Bias Match 상자 z 0.16~0.50만 앞으로 튀어나옴). 좌·우 옆면은 2단 회색 볼트 패널과 한 평면으로 이어지고, 옆면·전면 테두리를 따라 촘촘한 스테인리스 육각 볼트 링이 둘러져 있다. 좌측면에는 ATTENTION! · WARNING · ATTENTION interlocked panel, 우측면 후면부에는 WARNING · ATTENTION · 흰 시트, 전면에는 CAUTION/ATTENTION/WARNING 클러스터와 TOP HEAVY 스티커, 우측 전면에는 원형 쿨링 팬(그릴), 상단 좌우에는 리프팅 클램프/래치가 있고, 우측면 전면부에는 Ø0.21 m 원형 플랜지 패드 + 짧은 수평 스터브 + 90° 엘보 + 상단 카라의 굵은 은색 L자형 원통 배기구(R1, 상단 2.42 m)가 위로 솟아 있다.', specs: [['주파수', '13.56 MHz'], ['형상', '풀사이즈 1.06 m 폭 × 0.63 m 깊이 (2단 본체와 좌우·뒤 벽면 일직선, z −0.50~0.13 m)'], ['쿨링', '우측 전면 원형 쿨링 팬'], ['리프팅', '상단 좌우 리프팅 클램프 ×2'], ['배기', '은색 L자형 원통 배기구 (우측면 전면부→위, 상단 2.42 m)']], tag: 'Cb' },
    biasMatch: { ko: 'Bias Match (Lam 832-038915-101)', en: '2단 전면 매처 모듈 — 직사각 판금 도어 뒤 슬라이드식', role: 'TCP Coil 상자(2단) 전면 베이에 내장된 바이어스 RF 매처. 도어가 닫혀 있을 때는 도면(kiyo-cb-clean-tier2-crop.png) 그대로 수직으로 반듯한 직사각형 화이트 판금 도어로 마감된다 — 좌상단 노란 CAUTION 스티커, 중앙 상단 주황 WARNING + 노란 삼각 2개, 중앙 하단 노란 CAUTION 스티커, 좌하단 흰색 명판, 세로 볼트 3개, 상단 경첩 줄, 하단 좌우 사선 고정 브래킷 2개, 하단 중앙 잠금 래치, 우측 옆면 U자 손잡이. Bias Match 포커스 또는 GEN 커버 OFF·분해 시에만 도어가 벗겨지며, 은색 알루미늄 서랍 프레임과 좌측 세로 격벽 너머 녹색 Lam 제어 PCB(IC·커넥터·회색 리본 케이블), 흰 세라믹 구동 샤프트 2개와 은색 슬롯 플렉시블 커플링 4개, 갈색 PEEK 절연 블록, 흰색 COMET 밴드가 감긴 황동·니켈 진공 가변 커패시터(VVC) 2개(빨간 절연 부싱), 3회 감긴 황동 스파이럴 인덕터와 우측 보조 코일, 반투명 IN/OUT 수냉 튜브가 드러난다. 하부 척(ESC)으로 바이어스 RF를 정합해 공급한다.', specs: [['파트 번호', 'Lam 832-038915-101'], ['구성', 'COMET VVC ×2 + 스파이럴 코일'], ['구동', 'PCB + 샤프트/커플링 ×2'], ['냉각', '수냉 IN / OUT 튜브'], ['위치', '2단 TCP Coil 상자 전면 베이']], tag: 'Cb' },
    heaters: { ko: 'CDA 히터 커버 · 내장형 CDA 히터 (Built-in CDA Heater)', en: '∪-shaped sheet-metal heater cover + detailed built-in CDA heater', role: '2단 TCP Coil 상자(앞쪽 Bias Match 베이 뒤쪽) 좌·우 옆면의 회색 볼트 패널에 장착된 CDA 히터 조립체. 실물(920817·920819)처럼 위는 평평한 상판(살짝 돌출된 뚜껑 + 비경첩 쪽 납작한 래치 텅 + 상판 나사 5개)이고 아래가 둥근 ∪자형 회색 판금 커버가 안쪽이 빈 후드형으로 덮고 있다. 전면에는 고온 화상 WARNING 라벨과 양옆 노란 삼각 경고 스티커가 한 줄로 붙고, 수직 경첩 배럴은 좌측은 타공 그릴 쪽(앞) 모서리, 우측은 뒤쪽 모서리에 있다. 닫혀 있을 때는 ∪자형 커버 외관만 깔끔하게 보이고 아래로는 작은 스테인리스 글랜드 2개와 가는 편조·적·백 리드선만 내려와 옆면 하네스로 이어진다. 커버를 경첩 축으로 열면(‘CDA 히터 커버’ 칩 포커스 · GEN 커버 OFF · 챔버 분해 시) ∪ 공간 안에 내장된 CDA 히터 코어가 드러난다 — 열교환 그루브·클램프 밴드·8볼트 엔드 플랜지가 있는 은색 원통 배럴(Ø82), 바깥쪽 컷아웃 창으로 보이는 나선형 가열 코일과 흰 세라믹 포머, 흰 세라믹 새들·스트랩·패널 브래킷, 황동 단자 스터드·육각 너트가 달린 세라믹 터미널 블록, 세라믹 비즈가 꿰어진 적·백·흑 고온 리드, 써모스탯 캡슐·TC 프로브, 황동 CDA 가스 피팅과 스테인리스 튜브. 커버 앞쪽 패널에는 사각 타공 그릴이 있다.', specs: [['구성', '∪자형 판금 히터 커버 ×2 (좌·우, 경첩 오픈식)'], ['커버 외관', '평평한 상판 뚜껑 + 래치 텅 + 경첩 배럴 · WARNING + 노란 삼각 스티커 ×2'], ['내부 (v33)', '원통 배럴 + 케이지·나선 코일 · 세라믹 새들·터미널 · 황동 피팅 · 써모스탯/TC'], ['부속', '수직 경첩 힌지 · 하단 글랜드 2개 + 편조 리드선 · 사각 타공 그릴'], ['위치', '2단 TCP Coil 상자 좌·우 옆면 (Bias Match 베이 뒤쪽)']], tag: 'Cb' },
    genCover: { ko: 'GEN Cover (바퀴형 이동식 판금 카트 · v36)', en: 'Wheeled sheet-metal GEN cart — 3 rounded honeycomb cut-outs, stepped top (v36)', role: 'Cb 바닥 정면의 탈착형 제너레이터 커버(현장 사진 1000012872 기준 v36). 12 mm 흰 분체도장 판금 셸(폭 0.68·깊이 0.78·높이 0.51 m)의 전면은 통째로 절단 가공한 세로 3연 둥근 모서리 컷아웃(넓은 흰 판금 프레임 · 어두운 웰 · 촘촘한 허니콤 메쉬 · 안쪽 5엽 팬 실루엣)으로, 과장된 회색 프레임·블록·볼트를 모두 제거했다. 왼쪽 모서리에는 슬림 경첩 2개와 소형 키 실린더, 하단 스커트에는 작은 배기 슬롯, 상단 스트립에는 축소된 실제 비율의 WARNING·GEN COVER · 2300 KIYO E 명찰·Lam 로고가 붙는다. 상판은 얇은 판금 핸들 포켓(슬림 접이식 U 핸들) → 39.6° 경사 램프 → 앞-오른쪽 +58 mm 스텝 리드(둥근 모서리 · 슬림 드로 래치 2개) → 낮은 후면 서비스 리드(+8 mm) 순으로 매끈하게 단차를 이룬다. 오른쪽 옆면은 플러시 점검 도어(슬림 힌지 2·플러시 캠 락·얇은 섀도 갭), 작은 타공 밴드, 슬림 원형 케이블 그로밋이며, 바닥에는 중하중 산업용 캐스터 4기(우레탄 휠 Ø84 mm · 스틸 포크 · 브레이크 페달)와 4개의 스레드 레벨링 풋이 있다. 커버를 들어내면(GEN 커버 OFF) 내부 구조 프레임(코너 포스트·알루미늄 랙 레일·케이블 트렁킹·구리 접지 바)과 v36 3D 입체화 LVBP/HVBP 본체·청/적 냉각수 호스·배선이 드러난다.', specs: [['형상', '흰 분체도장 판금 카트 셸 0.68×0.78×0.51 m + 단차형 상판'], ['전면', '관통 절단 둥근 모서리 3연 컷아웃 (허니콤 메쉬 + 팬 실루엣) · 슬림 경첩·키 실린더'], ['상판', '얇은 핸들 포켓(슬림 U 핸들) · 39.6° 경사 램프 · +58 mm 스텝 리드(슬림 래치) · 낮은 후면 리드'], ['측면', '플러시 점검 도어(슬림 힌지·플러시 캠 락) · 작은 타공 밴드 · 슬림 그로밋'], ['바퀴', '중하중 캐스터 ×4 (우레탄 휠 Ø84 mm · 브레이크) + 스레드 레벨링 풋 ×4'], ['재질', '무광 분체도장 강판 · 소형 M4/M5 스케일 하드웨어 · 얇은 판금 이음새']], tag: 'GEN' },
    lvbp: { ko: 'GEN · LVBP (Low Voltage Bias Power) — v36 3D', en: 'Advanced Energy Apex 1513 / Lam 660-032596-014 (v36 3D hardware)', role: '저전압 바이어스용 RF 제너레이터(1.5 kW · 13.56 MHz · 208 V 3상, AE Apex 1513 / Lam 660-032596-014). v36에서 2D 스티커 패널을 없애고 전면·상단을 실제 3D 지오메트리로 재작성했다: 양극 산화 다크 패널 위에 후드형 4핀 208 V AC 입력(4핀·바일 래치), 3극 차단기 블록과 돌출 토글 레버 3개, User 25핀·Host 9핀 D-Sub(플랜지·잭스크루·핀 배열), CEX In/Out 동축 잭, N형(7/16 DIN) RF 출력 커넥터(4볼트 플랜지·육각 락 너트·세라믹 절연체·중심 핀), 개별 3D LED 렌즈 6개(크롬 베젤), 접지 스터드(황동·육각 너트), 오목 베젤 LCD 디스플레이(유리창·APEX 1513 RF ON · 1500 W · 13.56 MHz)와 멤브레인 키 4개, 테스트 잭이 있다. 수냉 퀵디스커넥트 2개에는 파란 OUT·빨간 IN 호스가 연결되고, 검은 RF 동축·다크 그레이 208 V 하네스·제어 케이블이 데크 스트립을 따라 오른쪽 틈으로 정돈되어 Cb 하부 프레임으로 이어진다. 양쪽 옆면에는 슬림 와이어 팬 가드와 L 브래킷이 있다.', specs: [['모델', 'AE Apex 1513 / Lam 660-032596-014'], ['출력', '1.5 kW · 13.56 MHz'], ['전원', '208 V 3상 (후드형 4핀 입력 + 바일 래치)'], ['차단기', '3극 블록 + 돌출 토글 레버 3개'], ['커넥터', 'N형 RF OUT(락 너트) · D-Sub 25/9핀 · CEX In/Out · 접지 스터드'], ['표시', '오목 LCD(유리창) + 키 4개 · 3D LED 렌즈 6개'], ['냉각', '블루 OUT / 레드 IN 퀵디스커넥트 + 호스 · 슬림 팬 가드']], tag: 'GEN' },
    hvbp: { ko: 'GEN · HVBP (High Voltage Bias Power) — v36 3D', en: 'Advanced Energy Paramount 3013 / Lam 660-078399-105 (v36 3D hardware)', role: '고전압 바이어스용 RF 제너레이터(3 kW · 13.56 MHz · 208 V 3상, AE Paramount 3013 / Lam 660-078399-105). v36에서 브러시드 실버 전면 판금 패널에 실제 3D 형상으로 7단 경사 루버 슬랫과 얇은 실버 프레임을 만들고, 검은 Paramount 3013 배지판, 상태 LED 렌즈 6개(크롬 베젤, AC On~Alarm), Service 9핀 D-Sub, 오목 LCD(유리창 · PARAMOUNT 3013 · 3.0 kW · 13.56 MHz)와 키 4개, QR/바코드 스티커·AE 배지를 배치했다. 상단 커넥터 데크는 전면 3D화: CEX 동축 잭 ×4, 빨간 DIP 스위치 뱅크 ×8, Host 9핀 D-Sub, 와이어 바일이 달린 4핀 AC 전원 입력, N형 RF 출력(락 너트), 블루 OUT / 레드 IN 수냉 퀵디스커넥트, User 25핀 D-Sub, PE 접지 스터드가 모두 돌출 지오메트리로 올라가 있다. 양쪽 옆면에는 슬림 팬 가드·통풍 슬롯·L 브래킷이 있고, 검은 RF 동축·파란/빨간 수냉 호스·208 V 하네스·제어 케이블이 상단에서 오른쪽 틈으로 정돈되어 내려간다.', specs: [['모델', 'AE Paramount 3013 / Lam 660-078399-105'], ['출력', '3 kW · 13.56 MHz'], ['전면', '브러시드 실버 패널 · 3D 7단 경사 루버 슬랫 · Paramount 3013 배지'], ['커넥터', 'N형 RF · AC 4핀+바일 · D-Sub 25/9핀 · CEX ×4 · DIP ×8 · PE 스터드'], ['수냉', '블루 OUT / 레드 IN 퀵디스커넥트 + 호스'], ['표시', '오목 LCD(유리창) + 키 4개 · 3D LED 렌즈 6개'], ['설치', '슬림 팬 가드 · 통풍 슬롯 · L 브래킷']], tag: 'GEN' },
    liftRail: { ko: '수직 리프트 레일 (우측 앞 모서리)', en: 'Front-corner vertical lift rail column', role: 'v32: Cb 우측면 중앙에서 가장 앞쪽(+Z) 모서리로 이동한 승강 레일. 가이드 채널(2열 수직 슬롯) + 폴리싱 사각 마스트(상단 2.91 m) + 상단 드라이브 박스와 세로 폴리싱 실린더 + 백플레이트 뒤 녹색 인터록 PCB·어큐뮬레이터·캐리지 + 2단 흰 타공 하부 컬럼(상단 스위치 박스·하단 타공 섀시)으로 구성된다.', specs: [['슬롯', '2열 수직 가이드 그루브'], ['상단', '드라이브 박스 + 세로 폴리싱 실린더 (y 1.89~2.23)'], ['마스트', '폴리싱 스퀘어 마스트 상단 2.91 m'], ['하단', '흰 타공 컬럼 2단 구조 + 바닥 마운트'], ['위치', 'Cb 우측 앞(+Z) 모서리']], tag: 'Cb' },
    tcpCoil: { ko: 'TCP 코일 (동심 이중 코일)', en: 'Dual Concentric Transformer-Coupled Plasma Coil', role: '유전체 윈도우 위에서 13.56MHz RF를 유도 결합해 고밀도 플라즈마를 만드는 구리 코일. 내외측 코일 전류비로 방사형 균일도를 튜닝한다.', specs: [['주파수', '13.56 MHz'], ['구조', '내측 + 외측 동심 코일'], ['파워', '2,000 ~ 3,000 W'], ['재질', '적동 (Copper)']], tag: 'Chamber' },
    window: { ko: '유전체 윈도우', en: 'Dielectric Window (Al₂O₃ / Quartz)', role: 'TCP 코일과 플라즈마를 분리하는 고순도 유전체 창. RF 전력을 투과시키고 챔버 진공을 유지한다.', specs: [['재질', '알루미나 / 쿼츠'], ['두께', '~25 mm'], ['냉각', 'EPC 온도 제어'], ['위치', '코일 하부']], tag: 'Chamber' },
    injector: { ko: '가스 인젝터 (Center + Edge)', en: 'Multi-zone Gas Injector', role: '중앙 노즐이 윈도우 중심을 관통해 웨이퍼 상면으로 가스를 분사하고, 벽면의 Edge 인젝터 링이 외곽 유량을 보정한다.', specs: [['가스', 'Cl₂ / HBr / SF₆ / CF₄ / O₂ / Ar'], ['제어', 'Horiba/Fujikin MFC (sccm)'], ['분배', 'Center / Edge 독립 제어'], ['재질', '세라믹 / 스테인리스']], tag: 'Chamber' },
    plasma: { ko: '플라즈마 (ICP 방전)', en: 'Inductively Coupled Plasma — toroidal glow', role: 'TCP 코일 아래에서 형성되는 고밀도 유도 결합 플라즈마. 토로이달(도넛) 형태로 가장 밝게 발광한다.', specs: [['방전', 'ICP (유도 결합)'], ['밀도', '~10¹¹ cm⁻³'], ['압력', '2 ~ 100 mTorr'], ['발광', '토로이달 보라/시안']], tag: 'Chamber' },
    esc: { ko: 'ESC (정전 척)', en: 'Electrostatic Chuck — 4-zone', role: '웨이퍼를 정전력으로 고정하는 세라믹 척. 4개 히터 존으로 웨이퍼 온도를 구역별로 제어하고 후면 He 가스로 열을 전달한다.', specs: [['존', '4-zone (동심 히터)'], ['척킹', 'Johnsen-Rahbek'], ['온도', '-20 ~ 80 °C'], ['냉각', '후면 He 열전도']], tag: 'Chamber' },
    wafer: { ko: '300 mm 웨이퍼', en: 'Silicon Wafer — 300 mm', role: '식각 공정이 진행되는 실리콘 기판. ESC 위에 놓이며 Lift Pin으로 승하강한다.', specs: [['크기', '300 mm (Ø)'], ['두께', '775 µm'], ['노치', '하단 정렬']], tag: 'Chamber' },
    edgering: { ko: '에지링 (포커스 링)', en: 'Top / Cover Edge Ring', role: '웨이퍼 외곽 3mm 영역의 플라즈마 시스를 평탄화해 이온 입사를 수직으로 유지하는 소모성 링.', specs: [['재질', '단결정 Si / 쿼츠'], ['역할', '시스 평탄화'], ['소모품', '두께 마모 관리'], ['교체', '로봇 자동 교체(GX)']], tag: 'Chamber' },
    lifpin: { ko: 'Lift Pin ×3', en: 'Wafer Lift Pin', role: '웨이퍼를 ESC 위에서 들어올려 로봇 블레이드와 주고받게 하는 3개의 세라믹 핀.', specs: [['수량', '3개'], ['재질', '세라믹'], ['승강', '약 10 ~ 15 mm']], tag: 'Chamber' },
    apc: { ko: 'APC 밸브 (TGV · 펜듈럼 스로틀 게이트 밸브)', en: 'VAT Series 65.0 Pendulum Throttle Gate Valve (TGV) — cutaway v37', role: '챔버 출구와 TMP 입구 사이(y 0.47~0.57 m)에 직결된 VAT Series 65.0 펜듈럼 스로틀 게이트 밸브. v37에서 기울어진 원판 1장과 막대기 1개만 있던 v36 단면을 폐기하고 실제 밸브 구조로 다시 세웠다: 상·하 ISO-F 플랜지(Ø 0.42~0.60 m, 12볼트 링)와 하드 아노다이즈드 밸브 바디를 챔버 절개창과 같은 각도로 잘라 안쪽을 드러냈고, 상단에는 O-ring 홈 2줄이 파인 밸브 시트 링과 스프링식 Viton 실링 링·가이드 핀이 들어 있다. 측면(+X)으로 오프셋된 회전 피벗 축(x +0.175 m)에 펜듈럼 스윙 암과 원형 쓰로틀 플레이트(Ø 0.288 m)가 달려 약 20° 개도(스로틀) 위치에서 초승달 모양 유로를 남긴다. 바깥(+X)에는 스텝퍼 모터 액추에이터(수직 실린더 + 방열 핀 7매 · D-Sub 15 커넥터 · 검은 케이블 글랜드 · VAT 노란 명판 · 개도 인디케이터 창)와 공압 솔레노이드 블록·파란 공압 튜브가 붙는다.', specs: [['형식', 'VAT Series 65.0 펜듈럼 스로틀·아이솔레이션 (TGV)'], ['바디', '하드 아노다이즈드 알루미늄(EN AW-6082) · ISO-F 플랜지'], ['구동', '스텝퍼 모터 + 엔코더 (24 VDC) · 공압 실링링 리프트'], ['밸브 시트', 'O-ring 홈 ×2 · Viton 실링 링 · 가이드 핀 ×8'], ['플레이트', 'Ø 0.288 m 펜듈럼 원판 · 오프셋 피벗 축(+X) · 스윙 암'], ['개도', '0 ~ 100 % (모델은 약 20 % 스로틀 위치)']], tag: 'Chamber' },
    tmp: { ko: 'TMP (터보분자펌프 — Edwards STP 마그레브)', en: 'Edwards STP-iXA3306C Magnetically Levitated Turbomolecular Pump — cutaway v37', role: '챔버·APC 아래(y 0.10~0.47 m)에 수직 직결된 Edwards STP-iXA3306C 마그레브 터보분자펌프. v37 단면도는 평평한 원판 4장을 폐기하고 실제 터보펌프 구조로 다시 세웠다: 절개된 스테인리스 케이싱(외벽 0.188·내벽 0.162 m, 하단 플랜지에 청/적 워터쿨링 채널) 안에 중앙 회전 샤프트와 원뿔형 로터 허브, 5단 방사형 경사 로터 블레이드(22/22/20/18/16매, 20~29° 피치, 팁 반경 0.158→0.146 m), 로터 단 사이에 고정된 5단 스테이터 블레이드 링(20매씩, 반대 경사)이 번갈아 들어간다. 상·하 래디얼 마그네틱 베어링과 스러스트 디스크의 구리 코일 권선, 하단 드라이브 모터(로터 캔 + 부분 절개된 스테이터 + 구리 권선 24개)가 단면으로 보이며, 오른쪽 아래 KF40 배기 포트에서 벨로우즈 → 주황/적갈색 MKS 실리콘 히터 재킷 포라인(스트랩·리드선)이 이어진다. 제원은 배기속도 3,200 L/s(N₂, ISO320F), 27,700 rpm, 궁극압 10⁻⁷ Pa, 200~240 V, 80~83 kg.', specs: [['모델', 'Edwards STP-iXA3306C 마그레브 (5축 자기베어링)'], ['배기속도', '3,200 L/s N₂ · 2,800 L/s Ar · 2,300 L/s H₂ (ISO320F)'], ['회전수', '27,700 rpm · 기동 < 10 min'], ['베어링', '상·하 래디얼 + 스러스트(축방향) 구리 코일 + 디스크'], ['로터/스테이터', '5단 경사 로터 블레이드(최대 22매) + 5단 고정 스테이터 ×20'], ['모터·냉각', '하단 드라이브 모터 + 하단 플랜지 워터쿨링 채널(청/적)'], ['배기 포트', 'KF40 · 벨로우즈 · MKS 히터 재킷 포라인'], ['궁극압', '10⁻⁷ Pa (10⁻⁹ Torr)']], tag: 'Chamber' },
    chamber: { ko: '프로세스 챔버 바디', en: 'Anodized Al Chamber + Y₂O₃ Liner', role: '양극산화 알루미늄 바디에 Y₂O₃ 세라믹 라이너를 입힌 진공 챔버. 내벽 온도를 60~80°C로 유지해 부산물 증착을 억제한다.', specs: [['재질', '양극산화 Al + Y₂O₃'], ['내벽온도', '60 ~ 80 °C'], ['압력', '2 ~ 100 mTorr'], ['슬릿밸브', 'VAT']], tag: 'Chamber' },
    pipe: { ko: '보온 배관', en: 'Thermal-insulated process line', role: '챔버 하부 왼쪽으로 내려와 TMP 상부 몸체(x −0.17, y 0.47 m)에 꽂히는 회색 단열 공정 배관. v37에서 굵기를 0.068 m로 줄이고 끝단을 새 TMP 몸체 표면에 맞춰 다시 쟀다(기존에는 TMP 왼쪽 어깨를 뚫고 들어갔다).', specs: [['단열', '실리콘 폼 랩 (Ø 0.068 m)'], ['연결', '3단 하부 → TMP 상부 몸체 왼쪽']], tag: 'Cb' },
    turbopump: { ko: 'VAT TGV + Edwards STP-iXA3306C TMP + 러핑 밸브·이그져스트 (v42)', en: 'Ø 0.46 m VAT Pendulum TGV (ceiling-flush) · smooth brushed-stainless Edwards STP-iXA3306C TMP rebuilt from the real photo · foreline + pneumatic roughing valve bypass + KF10 N2 purge (v42)', role: 'Cb 하부 오픈 프레임 중앙, 챔버 천장(y 0.910 m)에 매달린 진공 펌핑 스택과 뒷단 배기 계통. v42는 v41의 Edwards STP-iXA3306C TMP 본체를 실물 사진(PROVAC STP-iXA3306C) 기준으로 전면 재구축했다(스택 y 0.365~0.910 m, TMP 높이 0.405 m) — 없던 마룬 이중 클램프 밴드와 냉각 핀 7매를 전부 제거하고, 매끈한 브러시드 스테인리스 원통 바디(입구 플랜지 → 넥 → 원추 숄더 → 메인 원통 → 홈 → 하단 링 밴드 → 타원창 링 → 볼트 체결 하부 스커트)와 검정 베이스 + 빨간 일체형 컨트롤러로 실제 비율을 맞췄다. 위에서부터: ① VAT Series 65.0 펜듈럼 TGV(y 0.770~0.910 m, 높이 0.140 m, 플랜지 Ø 0.46 m) — 상단 ISO-F 플랜지(0.892~0.910) 윗면이 Cb 천장판 밑면에 틈 없이 밀착(12볼트 링 아래쪽 림 y 0.8945), 하단 ISO-F 플랜지(0.770~0.786)가 TMP 입구 플랜지와 12볼트 체결, 하드 아노다이즈드 바디(y 0.786~0.892)와 +X 오프셋 샤프트 하우징, VAT 로고·개도 인디케이터·소켓 스크류 y 0.839 중앙 배치, +X 스텝퍼 액추에이터(0.58× 컴팩트, 방열 핀 6매, D-Sub, 노란 VAT 명판, 최고부 y 0.904), 왼쪽 앞 공압 실린더+솔레노이드+파란 공압 튜브 ② Edwards STP-iXA3306C 마그레브 TMP(y 0.365~0.770 m, 높이 0.405 m, 입구 플랜지 Ø 0.42 m·메인 원통 Ø 0.37 m) — 실물 사진처럼 마룬 밴드·냉각 핀이 없는 매끈한 브러시드 스테인리스 일체형 바디: 입구 ISO-F 플랜지(0.752~0.770) → 넥 r 0.174(0.725~0.752) → 원추 숄더(0.682~0.725) → 메인 원통(0.571~0.682, 전면 하단 ROTATION 스티커·왼쪽 앞 EDWARDS STP-iXA3306C 소형 명판) → 어두운 원주 홈(0.564~0.573) → 하단 링 밴드 r 0.1865(0.536~0.566, 오른쪽 측면 소켓 캡 스크류 2개) → 타원창 링 r 0.163(0.502~0.536, 사각 타원 창 16개) → 하부 스커트 r 0.162(0.457~0.502, 상·하단 6각 볼트 열). 스커트 정면 중앙에 4볼트 직사각형 HOT SURFACE 경고 라벨 브래킷(일어 高温注意 + 노란 열기 삼각 + WARNING), 왼쪽 앞(−42°) 원형 커넥터 피드스루 브래킷, 오른쪽 32° KF40 배기 포트(y 0.512, Ø 55 mm 실물 크기), 왼쪽 KF10 퍼지 포트(y 0.470). 아래로 검정 아노다이즈드 베이스 플레이트(0.435~0.457, 양옆 스테인리스 수냉 티 피팅 — 왼쪽에서 청/적 냉각 호스가 천장 y 0.902까지 상승) + 빨간 일체형 컨트롤러(0.344×0.338×0.070, y 0.365~0.435) — 전면 매립 검정 커넥터 패널(MAIN POWER 스위치·AC 인렛·X3·K1 REMOTE 25p·K4 COM2·K5 COM1·POWER FAILURE DETECTION LED 3개·E1 STP-Link·X4 OPTION). 바닥 받침대 없이 천장 현수라 y 0.12~0.365 하부에 배기 배관이 훤히 보인다. ③ (4A) 메인 포라인/이그져스트 — KF40 배기 포트 → KF40 벨로우즈 → 실버 엘보 → 주황/적갈색 MKS 실리콘 히터 재킷 수직관(r 0.053, 스트랩 3개·적/백 히터 리드·흰 MKS 라벨) → 아래 엘보 → 수평관(y 0.150, 오른쪽 베이스 레일 방향) → 포라인 격리 게이트 밸브(가공 알루미늄 바디·VAT 마크·공압 실린더·노란 개도 플래그·솔레노이드·파란 공기 튜브) → 이그져스트 매니폴드 티(스테인리스 3방 티) → 오른쪽 흰 베이스 레일(y 0.120) 위 바닥 드롭 플랜지(서브팹 드라이 러핑 펌프 연결구, 8볼트·EXHAUST 라벨). ④ (4B) 러핑 밸브 바이패스 라인 — 챔버 천장판 밑면 뒤/우측 빈 공간(x +0.375, z −0.170, y 0.894~0.910)에 챔버 러핑 포트 플랜지(8볼트·CHAMBER ROUGHING 라벨) → 스테인리스 스풀 → MKS 히터 재킷 바이패스 배관(r 0.031, 스트랩 3개·히터 리드) → 공압식 러핑 밸브(y 0.474~0.574: 가공 알루미늄 앵글 바디, 전면(+Z) 은색 공압 액추에이터 실린더·타이로드, 노란 OPEN/CLOSE 위치 인디케이터, 솔레노이드 블록·파란 공압 튜브, 노란 글자 ROUGHING VLV 라벨 데칼) → 스테인리스 배관(y 0.162)으로 오른쪽 옆을 따라 앞으로 → 이그져스트 매니폴드 티(격리 게이트 밸브 후단·드롭 플랜지 직전)로 합류. ⑤ KF10 N2 퍼지 — TMP 하단 왼쪽 측면(y 0.470) KF10 퍼지 포트 피팅(클램프·KF10 라벨) → 소형 퍼지 밸브(N2 PURGE 라벨·솔레노이드 코일·수동 니플) → 얇은 스테인리스 N2 퍼지 라인(r 0.006)이 바닥을 따라 앞쪽 흰 베이스 레일(y 0.120) 벌크헤드 피팅까지 이어진다. ⑥ 왼쪽 옆면 포라인 압력계 클러스터(임펄스 라인·핸드 밸브·Ø 112 mm 마노미터·v44 CM3 MKS Baratron E27H·신호 케이블·컨트롤러 왼쪽 면 스탠드오프 브래킷)와 5가닥 하네스(컨트롤러 상면 y 0.455에서 출발), v31 공정 라인은 새 TMP 높이에 맞춰 재정합. Bias Match는 하부 프레임이 아니라 2단 TCP Coil 상자 전면 베이에 있다.', specs: [['구성', 'VAT 펜듈럼 TGV(천장 y 0.91 직결) → Edwards STP-iXA3306C TMP → KF40 벨로우즈 → MKS 히터 재킷 포라인 → 포라인 격리 게이트 밸브 → 이그져스트 매니폴드 티 → 드롭 플랜지 / 챔버 러핑 포트 → 공압 러핑 밸브 → 같은 티 / KF10 N2 퍼지 라인'], ['스케일', 'v42 — 스택 y 0.365~0.910 m (TGV 0.140 + TMP 0.405) · TGV 플랜지 Ø 0.46 m · TMP 입구 플랜지 Ø 0.42 m·메인 원통 Ø 0.37 m · 컨트롤러 0.344×0.338×0.070 m + 검정 베이스 0.360×0.352 m · 천장 현수(바닥 받침대 없음)'], ['TGV', 'VAT Series 65.0 · 하드 아노다이즈드 바디 · y 0.770~0.910(상단 플랜지 0.892~0.910 천장 밀착, 하단 플랜지 0.770~0.786) · ISO-F 12볼트 플랜지 Ø 0.46 m · +X 스텝퍼 액추에이터(0.58×, 최고부 0.904) · 개도 인디케이터'], ['TMP', 'Edwards STP-iXA3306C 실물 사진 기준 (y 0.365~0.770, 높이 0.405 m) · 매끈한 브러시드 스테인리스 원통 일체형 바디(마룬 밴드·냉각 핀 없음) · 넥·원추 숄더·메인 원통·홈·하단 링 밴드·타원창 링·볼트 스커트 · 전면 HOT SURFACE 경고 라벨 브래킷 · KF40 배기 포트(32°, y 0.512) · 검정 베이스 + 빨간 컨트롤러(높이 0.070, 매립 커넥터 패널)'], ['이그져스트(4A)', 'KF40 배기 포트(32°, y 0.512, Ø 55 mm) → KF40 벨로우즈(Ø 49) → 실버 엘보 → MKS 히터 재킷 수직관(r 0.053)·수평관(y 0.150) → 포라인 격리 게이트 밸브 → 이그져스트 매니폴드 티 → 오른쪽 베이스 레일 드롭 플랜지(y 0.120)'], ['러핑 밸브(4B)', '챔버 러핑 포트 플랜지(천장 y 0.910 밑면, x 0.375·z −0.170) → SS 스풀 → MKS 히터 재킷 바이패스관(r 0.031) → 공압식 러핑 밸브(은색 실린더·노란 OPEN/CLOSE 인디케이터·솔레노이드·파란 공압 튜브·ROUGHING VLV 라벨) → y 0.162 배관 → 매니폴드 티 합류'], ['N2 퍼지', 'KF10 퍼지 포트 피팅(TMP 하단 왼쪽 y 0.470) → 소형 퍼지 밸브(N2 PURGE) → 얇은 스테인리스 N2 퍼지 라인(r 0.006) → 앞쪽 흰 베이스 레일 벌크헤드'], ['냉각·계기', '검정 베이스 양옆 스테인리스 수냉 티 피팅(y 0.446) + 왼쪽 청/적 호스(천장 y 0.902) · 왼쪽 옆면 포라인 마노미터(mTorr) + CM3 · FORELINE MKS Baratron E27H(v44) · 스탠드오프 브래킷'], ['위치', 'Cb 하부 오픈 프레임 중앙 · 왼쪽 페데스탈과 오른쪽 섀시 사이 · 챔버 천장 현수 · 러핑 라인은 뒤/우측(x +0.375, z −0.170)에서 오른쪽 레일로']], tag: 'Cb' },
    manometers: { ko: 'CM1 · CM2 · CM3 (분산 배치 — 좌측 챔버 · 우측 챔버 · 하부 포라인)', en: 'MKS Baratron E27H Heated Capacitance Manometers — CM1 CHAMBER L · CM2 CHAMBER R · CM3 FORELINE (distributed, v44)', role: 'v44에서 v43의 잘못된 좌측 3연 매니폴드 뱅크를 전부 삭제하고, 실제 Lam 2300 Kiyo 배치대로 3기를 각자의 제자리에 단품으로 분산 배치했다. CM1(CHAMBER L)은 Cb 3단 좌측 L3 열린 리세스의 KF-50 챔버 진공 포트 면에 짧은 엘보 어댑터·스풀을 물리고 소형 격리 밸브(−X 노브 핸들)를 거쳐 포트 바로 앞에 세운 E27H 1기(1 Torr, Ø 0.080 × 0.098 m 브러시드 스테인리스 원통 · 상단 28 mm 밴드 라벨 · 검정 캡 · 15핀 D-Sub + 케이블이 L3 상단 하네스로 합류). CM2(CHAMBER R)는 Cb 3단 우측 R3 벽면, 경사 센서 하우징 선반 바로 아래(x 0.490, y 1.075, z 0.030)에 새로 단 KF-25 챔버 진공 포트 플랜지 패드(4볼트)에서 웰드 보스·스풀·소형 격리 밸브(+Z 노브 핸들)를 거쳐 선반 밑에 세운 E27H 1기(10 Torr)이고 케이블이 뒤쪽으로 돌아 우측 하네스로 들어간다. CM3(FORELINE)는 하부 오픈 프레임 왼쪽 TMP 옆 포라인 임펄스 라인 라이저(기존 핸드 밸브·Ø 112 mm 다이얼 마노미터와 정합)에서 티·스풀·엘보로 갈라져 나온 E27H 1기(1000 Torr)이며 신호 케이블이 TMP 컨트롤러 좌상단으로 돌아간다. 세 기 모두 상단 밴드 라벨 · 곡면 스티커(CM1 · CHAMBER L / CM2 · CHAMBER R / CM3 · FORELINE) · 15핀 D-Sub 커넥터 · 색상 페룰(파랑/노랑/초록)이 붙는다.', specs: [['구성', 'MKS Baratron E27H 단품 ×3 분산 배치 (가열 매니폴드 없음)'], ['CM1 · 좌측 챔버', 'CHAMBER L · 1 Torr (low range, process control) · L3 KF-50 챔버 진공 포트 · 엘보 어댑터·스풀·소형 격리 밸브(−X 노브)'], ['CM2 · 우측 챔버', 'CHAMBER R · 10 Torr (crossover, mid range) · R3 벽면 KF-25 포트 패드 · 선반 아래 · 격리 밸브'], ['CM3 · 하부 포라인', 'FORELINE · 1000 Torr (ATM, vent/rough check) · TMP 옆 임펄스 라인 라이저 · 핸드 밸브·다이얼 게이지 정합'], ['센서', 'E27H 원통 Ø 0.080 × 0.098 m · 45°C 히터 · 상단 밴드 라벨 · 검정 캡 · 15핀 D-Sub'], ['밸브', '소형 격리 밸브 (CM1 −X · CM2 +Z 너링 노브 핸들 · VCR/KF)'], ['연결', 'CM1 KF-50 포트 → L3 하네스 / CM2 KF-25 포트 → 우측 하네스 / CM3 포라인 임펄스 라인 → TMP 컨트롤러'], ['위치', 'CM1 x −0.585 · y 1.35~1.45 · z −0.045 (L3) / CM2 x 0.588 · y 1.10~1.20 · z 0.030 (R3) / CM3 x −0.270 · y 0.33~0.50 · z 0.372 (포라인)']], tag: 'Cb' },
  };

  /* ---------- v27: per-generation GEN UI (toggle labels, chips, part sheets) ---------- */
  const GEN_V = {
    kiyo: {
      toggle: { lvbp: ['Bias Gen · LVBP', 'LVBP (Apex 1513)'], hvbp: null },
      chip: { genCover: 'GEN Cover', lvbp: 'LVBP', hvbp: null },
      genName: 'LVBP · AE Apex 1513 ×1',
      parts: {
        genCover: {
          ko: 'GEN Cover (2300 Kiyo 단층 RF 카트)', en: 'Smooth single-deck white sheet-metal RF cart · 4 casters',
          role: '2300 Kiyo 초기형(65nm, 2004~2006)의 제너레이터 카트. 계단 컷아웃이나 오픈 측벽 없이 매끈한 직사각 단층 흰 판금 박스 커버가 4개의 회전 캐스터 위에 올라가 있다. 전면 중앙에 은색 U자 손잡이 1개, 손잡이 양옆으로 v35에서 프레임이 달린 검은 루버 흡기 그릴 2개(짙은 웰 + 루버 슬랫 + 보호망 + 모서리 육각 볼트)가 들어가고, 상판에는 타공 통풍 밴드와 낮게 솟은 뒤쪽 스텝 리드, 정면·옆면·상판 가장자리를 따라 밀집된 육각 볼트 링과 판금 이음매, 경고 라벨·GEN COVER · 2300 KIYO 명찰, 옆면 타공 밴드, 후면 케이블 그로밋이 보강되었다. 커버를 들어내면(GEN 커버 OFF) 안쪽의 단일 AE Apex 1513 제너레이터(LVBP — LCD 상태 스트립·버튼·육각 볼트·팬 가드 보강)와 단순 배선이 드러난다.',
          specs: [['형상', '매끈한 직사각 단층 판금 박스 (계단 컷아웃 없음)'], ['바퀴', '산업용 회전 캐스터 ×4'], ['손잡이', '전면 중앙 U자 손잡이 ×1'], ['통풍', '전면 루버 흡기 그릴 ×2 · 상판 타공 밴드 · 옆면 타공 밴드'], ['마감', '육각 볼트 링 · 경고 라벨 · 명찰 · 케이블 그로밋'], ['내부', 'AE Apex 1513 (LVBP) ×1 + 단순 배선']], tag: 'GEN'
        },
        lvbp: {
          ko: 'GEN · LVBP (AE Apex 1513 · 2300 단일 제너레이터)', en: 'Advanced Energy Apex 1513 / Lam 660-032596-014',
          role: '2300 Kiyo 카트 안에 단일로 탑재된 AE Apex 1513(1.5 kW · 13.56 MHz · 208 V 3상). 짙은 차콜 3U 랙 본체의 커넥터 패널에 빨간 Apex 1513 로고, 3극 차단기 레버, 208 V 사각 4핀 입력 커넥터, 수냉 피팅 2개, N형 RF 출력, User 25핀·Host 9핀 D-Sub, CEX In/Out, 상태 LED 6개가 실물 그대로 들어 있다. 카트 안에서는 RF 동축 1줄·수냉 2줄·208 V/제어 하네스가 단순하게 데크 앞 스트립을 거쳐 오른쪽으로 빠져나가 Cb 하부 프레임으로 이어진다. v35에서 전면에 LCD 상태 스트립·멤브레인 버튼, 모서리 육각 볼트, 모델명 데칼, 양쪽 옆면 원형 철망 쿨링 팬 가드와 L 브래킷이 보강되었다.',
          specs: [['모델', 'AE Apex 1513 / Lam 660-032596-014'], ['출력', '1.5 kW · 13.56 MHz'], ['전원', '208 V 3상 (사각 4핀 입력 + 래치)'], ['냉각', '수냉 피팅 ×2 (Water Control)'], ['배선', '단순 배선 — RF 동축 1 · 수냉 2 · 208 V/제어 하네스'], ['위치', '2300 Kiyo 단층 RF 카트 내부']], tag: 'GEN'
        }
      }
    },
    k45: {
      toggle: { lvbp: ['Bias Gen · LVBP', 'LVBP (Apex 1513)'], hvbp: null },
      chip: { genCover: 'GEN Cover', lvbp: 'LVBP', hvbp: null },
      genName: 'LVBP · AE Apex 1513 (소형 카트)',
      parts: {
        genCover: {
          ko: 'GEN Cover (Versys Kiyo45 좌·우 AC 타워 + 소형 RF 카트)', en: 'Twin vertical AC/power boxes + low wheeled RF cart',
          role: 'Versys Kiyo45(45nm, 2006~2007)의 하부 구조. 좌·우 양옆에 세로로 선 수직 배전/AC 박스 2개가 마주 보고 서 있고, 그 사이 중앙의 열린 공간에 소형 바퀴형 RF 카트가 들어간다. 배전 박스는 흰 판금 타워에 상단 통풍 그릴과 열린 브레이커/컨택터 베이(차단기 레버·컨택터·배선 노출), AC DIST / POWER 명판이 붙어 있고, v35에서 전면·옆면 육각 볼트 링, 프레임 달린 옆면 타공 밴드, 208 V 명찰, 케이블 그로밋이 보강되었다. 소형 카트는 낮은 단층 흰 커버에 프레임 달린 전면 타공 밴드와 louver 흡기 그릴, 낮게 솟은 뒤쪽 스텝 리드, 육각 볼트 링, 라벨, 그로밋, 4개 캐스터로 굴러간다. 커버를 들어내면(GEN 커버 OFF) 카트 위의 AE Apex 1513(LCD 스트립·버튼·팬 가드 보강)과 양옆 수직 AC/배전 모듈의 내부 디테일이 드러난다.',
          specs: [['구성', '좌·우 수직 배전/AC 박스 ×2 + 중앙 소형 RF 카트'], ['카트', '낮은 단층 커버 + 전면 타공 밴드·louver 흡기 그릴 + 캐스터 ×4'], ['배전 박스', '열린 브레이커 베이 · 컨택터 · 터미널 · 배선 · 육각 볼트 링 · 옆면 타공 밴드'], ['내부', '소형 카트 위 Apex 1513 + 양옆 AC/배전 모듈']], tag: 'GEN'
        },
        lvbp: {
          ko: 'GEN · LVBP (AE Apex 1513 · Kiyo45 소형 카트)', en: 'Advanced Energy Apex 1513 / Lam 660-032596-014',
          role: 'Kiyo45 중앙 소형 카트 위에 올라간 AE Apex 1513(1.5 kW · 13.56 MHz · 208 V 3상). 차콜 3U 본체 커넥터 패널(Apex 1513 로고, 3극 차단기, 208 V 4핀 입력, 수냉 피팅 2개, N형 RF 출력, 25핀·9핀 D-Sub, CEX, LED 6개)이 그대로 보이고, RF 동축·수냉 2줄·208 V/제어 하네스가 카트 오른쪽과 오른쪽 AC 박스 사이 틈으로 빠져나가 Cb 하부 프레임으로 이어진다. v35에서 전면에 LCD 상태 스트립·멤브레인 버튼, 모서리 육각 볼트, 모델명 데칼, 양쪽 옆면 원형 철망 쿨링 팬 가드와 L 브래킷이 보강되었다.',
          specs: [['모델', 'AE Apex 1513 / Lam 660-032596-014'], ['출력', '1.5 kW · 13.56 MHz'], ['전원', '208 V 3상'], ['냉각', '수냉 피팅 ×2'], ['위치', 'Kiyo45 중앙 소형 바퀴 카트 위'], ['양옆', '수직 AC/배전 박스 2개 (AC DIST · POWER)']], tag: 'GEN'
        }
      }
    },
    c: {
      toggle: { lvbp: ['Bias Gen · LVBP', 'LVBP (Apex 1513)'], hvbp: ['Bias Gen · HVBP', '초기형 Paramount (HVBP)'] },
      chip: { genCover: 'GEN Cover', lvbp: 'LVBP', hvbp: 'HVBP' },
      genName: 'Apex 1513 / 초기형 Paramount',
      parts: {
        genCover: {
          ko: 'GEN Cover (Kiyo C 경사 카트 + 수직 제어 랙 XPV559)', en: 'Sloped-front white caster cart + vertical control rack',
          role: 'Kiyo C / CX(3x nm, 2008~)의 하부 앞 모서리. EMO 옆에 캐스터 4개가 달린 흰 판금 카트가 놓이는데, 뒷면은 수직이고 앞면이 위로 갈수록 뒤로 기우는 사다리꼴(경사 전면) 커버로 되어 있다. v35에서 경사면에 프레임 달린 타공 밴드와 louver 슬롯이 들어가고, 양쪽 사다리꼴 옆면·경사면·상판 가장자리에 육각 볼트 링, Lam 로고·WARNING 스티커·KIYO C · GEN CART 명찰, 옆면 케이블 그로밋이 보강되었다. 카트 오른쪽으로는 분리된 얇은 수직 제어 랙(XPV559 스타일)이 세로로 서 있어 세로 타공 패널과 상태 LED/브레이커 열, XPV559 명판, 육각 볼트 링, 상단 타공 벤트, CONTROL RACK 명찰이 있다. 커버를 들어내면(GEN 커버 OFF) 카트 안의 AE Apex 1513(LVBP) 또는 초기형 AE Paramount(HVBP — LCD 스트립·버튼·팬 가드·육각 볼트 보강)가 드러난다.',
          specs: [['카트', '사다리꼴 경사 전면 흰 판금 커버 + 캐스터 ×4 · 경사면 타공 밴드 + louver 슬롯'], ['마감', '육각 볼트 링 · Lam 로고 · 경고 스티커 · 케이블 그로밋'], ['제어 랙', '분리형 얇은 수직 제어 랙 — 세로 타공 패널 · LED 열 · XPV559 · 육각 볼트 · 상단 벤트'], ['위치', '하부 앞 모서리 (EMO 인접) + 우측'], ['내부', '카트형 AE Apex 1513 / 초기형 Paramount + 수직 제어 랙']], tag: 'GEN'
        },
        lvbp: {
          ko: 'GEN · LVBP (AE Apex 1513 · Kiyo C 경사 카트)', en: 'Advanced Energy Apex 1513 / Lam 660-032596-014',
          role: 'Kiyo C 경사 카트 안의 AE Apex 1513(1.5 kW · 13.56 MHz · 208 V 3상). 실물 그대로의 커넥터 패널(Apex 1513 로고, 3극 차단기 레버, 208 V 4핀 입력, 수냉 피팅 2개, N형 RF 출력, 25핀·9핀 D-Sub, CEX, 상태 LED 6개)이 경사 커버 안쪽에서 보이며, RF 동축·수냉 2줄·208 V/제어 하네스가 오른쪽으로 정돈되어 Cb 하부 프레임으로 이어진다. v35에서 전면에 LCD 상태 스트립·멤브레인 버튼, 모서리 육각 볼트, 모델명 데칼, 양쪽 옆면 원형 철망 쿨링 팬 가드와 L 브래킷이 보강되었다.',
          specs: [['모델', 'AE Apex 1513 / Lam 660-032596-014'], ['출력', '1.5 kW · 13.56 MHz'], ['전원', '208 V 3상'], ['냉각', '수냉 피팅 ×2'], ['위치', 'Kiyo C 경사 카트 내부']], tag: 'GEN'
        },
        hvbp: {
          ko: 'GEN · HVBP (초기형 AE Paramount)', en: 'Early Advanced Energy Paramount RF generator',
          role: 'Kiyo C 후기 / CX 구성에 쓰인 초기형 AE Paramount 바이어스 RF 제너레이터. 차콜 본체에 밝은 실버 판금 전면 패널이 달리고, 왼쪽에 가로 5줄 루버 통풍구, 왼쪽 아래 검은 Paramount 로고판, 오른쪽 검은 세로 스트립에 상태 LED 6개와 9핀 D-Sub가 있다. 후면 커넥터에서 나온 RF 동축·수냉·전원/제어 배선이 카트 뒤쪽과 오른쪽으로 빠져나가 Cb 하부 프레임으로 이어진다. v35에서 전면에 LCD 상태 스트립·멤브레인 버튼, 모서리 육각 볼트, 모델명 데칼, 양쪽 옆면 원형 철망 쿨링 팬 가드와 L 브래킷이 보강되었다.',
          specs: [['모델', 'AE Paramount (초기형)'], ['출력', '13.56 MHz · 208 V 3상'], ['전면', '실버 판금 패널 · 가로 5줄 루버 · Paramount 로고'], ['표시', '상태 LED 6개 + 9핀 D-Sub'], ['위치', 'Kiyo C 경사 카트 내부']], tag: 'GEN'
        }
      }
    },
    e: {
      toggle: { lvbp: ['Bias Gen · LVBP', 'LVBP (Apex 1513)'], hvbp: ['Bias Gen · HVBP', 'HVBP (Lam RF Gen)'] },
      chip: {},
      genName: 'LVBP Apex 1513 / HVBP Paramount 3013',
      parts: {}
    },
    f: {
      toggle: { lvbp: ['Bias Gen · LVBP', 'LVBP (Apex 1513)'], hvbp: ['Bias Gen · HVBP', 'HVBP (Paramount 3013)'] },
      chip: { genCover: 'GEN Cover', lvbp: 'LVBP', hvbp: 'HVBP' },
      genName: 'Paramount 3013 / Apex 1513 (통합 섀시)',
      parts: {
        genCover: {
          ko: 'GEN Cover (Kiyo F 통합 타공 하부 섀시 853-038269-624)', en: 'Integrated white perforated lower chassis / docking base · 6 casters',
          role: 'Kiyo F / FX(3D NAND, 2014~)의 통합 하부 섀시/도킹 베이스(853-038269-624). 분리된 소형 카트가 아니라 챔버 하부 전체를 받치는 대형 흰색 타공 판금 섀시가 6개의 회전 캐스터 위에 올라가 있다. 전면·측면·상판에 촘촘한 원형 타공 통풍구 배열이 있고, 전면 중앙에는 원형 케이블 컷아웃(안쪽 커넥터·PCB), 왼쪽에는 열린 스위치/접근 창(노란 커넥터·배선·PCB · 경첩·래치)이 있다. v35에서 접근 창과 원형 컷아웃 사이에 프레임 달린 검은 louver 흡기 그릴, 전면 둘레·옆면의 육각 볼트 링, KIYO F · 853-038269-624 명찰·경고 라벨, 내부 알루미늄 랙 레일·후면 팬 가드가 보강되었다. 커버 패널을 들어내면(GEN 커버 OFF) 전면·상단 커버가 열리며 내부의 AE Paramount 3013(HVBP — LCD 스트립·버튼·팬 가드 보강) 또는 Apex 1513(LVBP)과 통합 Cathode/Bias Match 섀시(VVC 2개·황동 코일·PCB)가 드러난다.',
          specs: [['파트 번호', '853-038269-624 (통합 하부 섀시/도킹 베이스)'], ['형상', '대형 흰색 판금 통합 섀시 (분리 카트 아님)'], ['바퀴', '산업용 회전 캐스터 ×6'], ['통풍', '전면·측면·상판 원형 타공 통풍구 배열 · 전면 louver 흡기 그릴'], ['디테일', '원형 케이블 컷아웃 · 좌측 스위치/접근 창 · 육각 볼트 링 · 명찰'], ['내부', 'Paramount 3013 / Apex 1513 + 통합 Cathode/Bias Match 섀시']], tag: 'GEN'
        },
        lvbp: {
          ko: 'GEN · LVBP (AE Apex 1513 · Kiyo F 통합 섀시)', en: 'Advanced Energy Apex 1513 / Lam 660-032596-014',
          role: 'Kiyo F 통합 하부 섀시 왼쪽 베이에 들어간 AE Apex 1513(1.5 kW · 13.56 MHz · 208 V 3상). 커넥터 패널(Apex 1513 로고, 3극 차단기 레버, 208 V 4핀 입력, 수냉 피팅 2개, N형 RF 출력, 25핀·9핀 D-Sub, CEX, LED 6개)이 그대로이며, RF 동축과 수냉 호스가 오른쪽 통합 Bias Match 섀시와 Cb 하부 프레임으로 이어진다. v35에서 전면에 LCD 상태 스트립·멤브레인 버튼, 모서리 육각 볼트, 모델명 데칼, 양쪽 옆면 원형 철망 쿨링 팬 가드와 L 브래킷이 보강되었다. v35에서 전면에 LCD 상태 스트립·멤브레인 버튼, 모서리 육각 볼트, 모델명 데칼, 양쪽 옆면 원형 철망 쿨링 팬 가드와 L 브래킷이 보강되었다.',
          specs: [['모델', 'AE Apex 1513 / Lam 660-032596-014'], ['출력', '1.5 kW · 13.56 MHz'], ['전원', '208 V 3상'], ['냉각', '수냉 피팅 ×2'], ['위치', 'Kiyo F 통합 하부 섀시 왼쪽 베이']], tag: 'GEN'
        },
        hvbp: {
          ko: 'GEN · HVBP (AE Paramount 3013 · Kiyo F 통합 섀시)', en: 'Advanced Energy Paramount 3013 / Lam 660-078399-105',
          role: 'Kiyo F 통합 하부 섀시 왼쪽 베이에 들어간 AE Paramount 3013(3 kW · 13.56 MHz · 208 V 3상). 어두운 차콜 본체에 밝은 실버 루버 전면 패널(7줄)과 Paramount 3013 로고판, 상태 LED 6개·9핀 D-Sub가 있고, 상단 커넥터 데크에 4핀 AC 입력, 수냉 피팅 2개, N형 RF 출력, 25핀 D-Sub, CEX 동축 4개, 빨간 DIP 스위치가 있다. RF 동축과 수냉 호스가 오른쪽 통합 Bias Match 섀시와 Cb 하부 프레임으로 이어진다.',
          specs: [['모델', 'AE Paramount 3013 / Lam 660-078399-105'], ['출력', '3 kW · 13.56 MHz'], ['전원', '208 V 3상 (4핀 AC 입력)'], ['전면', '실버 판금 패널 · 가로 슬롯 7줄'], ['위치', 'Kiyo F 통합 하부 섀시 왼쪽 베이']], tag: 'GEN'
        }
      }
    },
    gx: {
      toggle: { lvbp: ['Bias Gen 1', 'Bias Gen 1'], hvbp: ['Bias Gen 1+2', 'Bias Gen 1+2 (듀얼)'] },
      chip: { genCover: 'GEN Cover', lvbp: 'Bias Gen 1', hvbp: 'Bias Gen 2' },
      genName: 'Bias Gen 1 · Bias Gen 2 (듀얼 랙 모듈)',
      parts: {
        genCover: {
          ko: 'GEN Cover (Kiyo G·GX 풀폭 랙 섀시 · 쿨링 팬 3열)', en: 'Floor-hugging full-width dark rack chassis · 3 cooling fans · CB11~CB15 breaker panel',
          role: 'Kiyo G · GX(5/7nm FinFET, 2018~)의 GEN부. 바퀴 카트가 아니라 바닥에 밀착된 풀폭(full-width) 메탈릭/다크 통합 랙 섀시이고, 정면에 수평 3열 원형 쿨링 팬 그릴(팬 블레이드 + 동심 철망 보호망 + 허브)이 나란히 있다. 상판과 왼쪽 측면에는 CB11~CB15(GEN 1, GEN 2, 208V DC DIST, GEN, DISTRIBUTION · 측면 CB1~CB5) L자형 대형 인터록 브레이커 패널이 올라가 있고 3D 차단기 핸들·AC PWR 녹색 로커·푸시 버튼·Lam 명판·경고 라벨·육각 볼트 링이 붙어 있다. v35에서 정면 도어 좌측 경첩·우측 래치 손잡이, 프레임 달린 상·하단 타공 밴드, 옆면 육각 볼트 열, 모델 명찰, 랙 이어 육각 볼트가 보강되었다. 커버를 들어내면(GEN 커버 OFF) 전면 팬 패널이 열리며 내부의 랙 마운트형 RF 제너레이터(Bias Gen 1 · Bias Gen 2 — Paramount 3013 스타일 듀얼 모듈)가 나란히 드러난다.',
          specs: [['형상', '바닥 밀착형 풀폭 메탈릭/다크 통합 랙 섀시'], ['냉각', '정면 수평 3열 원형 쿨링 팬 (블레이드 · 철망 보호망)'], ['브레이커', 'CB11~CB15 상판 + CB1~CB5 측면 L자형 인터록 패널 · AC PWR 로커'], ['마감', '정면 경첩·래치 · 타공 밴드 · 육각 볼트 링 · 모델 명찰'], ['내부', 'Bias Gen 1 · Bias Gen 2 (Paramount 3013 스타일 듀얼 랙 모듈)'], ['바퀴', '없음 (레벨링 풋 + 플린스)']], tag: 'GEN'
        },
        lvbp: {
          ko: 'GEN · Bias Gen 1 (AE Paramount 3013 · 랙 마운트)', en: 'Rack-mount Bias RF generator 1 — Paramount 3013 style',
          role: 'Kiyo G·GX 랙 섀시의 첫 번째 바이어스 RF 제너레이터. AE Paramount 3013 스타일(3 kW · 13.56 MHz · 208 V 3상)의 어두운 차콜 3U 랙 마운트 모듈로, 밝은 실버 루버 전면 패널(7줄)과 Paramount 3013 로고판, 상태 LED 6개·9핀 D-Sub, 상단 커넥터 데크(4핀 AC 입력, 수냉 피팅 2개, N형 RF 출력, 25핀 D-Sub, CEX 동축 4개, 빨간 DIP)가 있다. 양옆에 랙 마운트 이어가 달리고 상단에 BIAS GEN 1 명판이 붙는다. 듀얼 구성에서는 왼쪽, 단일 모드에서는 섀시 중앙에 놓인다. v35에서 전면에 LCD 상태 스트립·멤브레인 버튼, 모서리 육각 볼트, 모델명 데칼, 양쪽 옆면 원형 철망 쿨링 팬 가드와 L 브래킷이 보강되었다.',
          specs: [['모델', 'AE Paramount 3013 스타일 / 랙 마운트'], ['출력', '3 kW · 13.56 MHz'], ['전원', '208 V 3상 (4핀 AC 입력) · 상단 커넥터 데크'], ['전면', '실버 루버 패널 · Paramount 3013 배지 · LED 6개'], ['위치', 'Kiyo G·GX 랙 섀시 내부 (듀얼 시 왼쪽)']], tag: 'GEN'
        },
        hvbp: {
          ko: 'GEN · Bias Gen 2 (AE Paramount 3013 · 랙 마운트)', en: 'Rack-mount Bias RF generator 2 — Paramount 3013 style',
          role: 'Kiyo G·GX 랙 섀시의 두 번째 바이어스 RF 제너레이터. Bias Gen 1과 같은 AE Paramount 3013 스타일(3 kW · 13.56 MHz · 208 V 3상)의 랙 마운트 모듈이 Bias Gen 1 오른쪽에 나란히 배치된다. 실버 루버 전면 패널과 Paramount 3013 로고판, 상태 LED 6개·9핀 D-Sub, 상단 커넥터 데크, 랙 이어, BIAS GEN 2 명판이 있다. v35에서 전면에 LCD 상태 스트립·멤브레인 버튼, 모서리 육각 볼트, 모델명 데칼, 양쪽 옆면 원형 철망 쿨링 팬 가드와 L 브래킷이 보강되었다.',
          specs: [['모델', 'AE Paramount 3013 스타일 / 랙 마운트'], ['출력', '3 kW · 13.56 MHz'], ['전원', '208 V 3상 (4핀 AC 입력)'], ['전면', '실버 루버 패널 · Paramount 3013 배지 · LED 6개'], ['위치', 'Kiyo G·GX 랙 섀시 내부 (듀얼 시 오른쪽)']], tag: 'GEN'
        }
      }
    }
  };
  function partInfo(id) {
    const G = GEN_V[V().id];
    if (G && G.parts && G.parts[id]) return G.parts[id];
    return PARTS[id];
  }

  /* ---------- renderer / scene ---------- */
  const canvas = $('gl');
  const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = (function () {
    const c = document.createElement('canvas'); c.width = 16; c.height = 256;
    const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#141b23'); g.addColorStop(0.55, '#202a34'); g.addColorStop(1, '#2c3742');
    x.fillStyle = g; x.fillRect(0, 0, 16, 256);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  })();

  const camera = new THREE.PerspectiveCamera(42, 1, 0.05, 120);
  camera.position.set(5.6, 4.6, -7.2);
  scene.fog = new THREE.Fog(0x1a222b, 16, 40);

  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.minDistance = 1.0; controls.maxDistance = 22;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.autoRotateSpeed = 1.1;
  controls.target.set(0, 1.25, 0.8);
  controls.addEventListener('start', function () { tween = null; });

  /* ---------- lights (rig rotates 180° for Cb/Chamber modes) ---------- */
  const lightRig = new THREE.Group(); scene.add(lightRig);
  const hemi = new THREE.HemisphereLight(0xdde4ee, 0x3c4248, 0.17); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff6ea, 0.5);
  key.position.set(5.0, 9.5, -5.0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 1; key.shadow.camera.far = 30;
  key.shadow.camera.left = -6.2; key.shadow.camera.right = 6.2; key.shadow.camera.top = 6.2; key.shadow.camera.bottom = -6.2;
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.012; key.shadow.radius = 3;
  lightRig.add(key); lightRig.add(key.target); key.target.position.set(0, 1.0, 0.5);
  const fill = new THREE.DirectionalLight(0xdbe9ff, 0.15); fill.position.set(-7, 5, 4.5); lightRig.add(fill);
  const rim = new THREE.DirectionalLight(0xffffff, 0.13); rim.position.set(0.5, 4, 8.5); lightRig.add(rim);
  // v24: small interior fill lights for the open Bias Match drawer (Cb bay + chamber cutaway)
  const bmLight = new THREE.PointLight(0xfff0dc, 0, 2.2, 2.0); bmLight.position.set(0.02, 1.82, 0.74);
  const chBmLight = new THREE.PointLight(0xfff0dc, 0, 2.2, 2.0); chBmLight.position.set(0.86, 1.86, 0.78);
  // v25: interior fill lights for the open C-cover CDA heater cavity (left side wall)
  const heatLight = new THREE.PointLight(0xfff0e4, 0, 2.0, 1.8); heatLight.position.set(-0.705, 1.800, -0.350);
  const chHeatLight = new THREE.PointLight(0xfff0e4, 0, 2.0, 1.8); chHeatLight.position.set(-0.660, 1.800, -0.290);
  if (window.innerWidth < 700) { key.shadow.mapSize.set(1024, 1024); }

  /* ---------- procedural cleanroom environment (PMREM) ---------- */
  (function buildEnv() {
    const pm = new THREE.PMREMGenerator(renderer);
    const es = new THREE.Scene();
    const roomMat = new THREE.MeshBasicMaterial({ color: 0x1c2024, side: THREE.BackSide });
    const room = new THREE.Mesh(new THREE.BoxGeometry(40, 16, 40), roomMat); room.position.y = 6; es.add(room);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: 0x2a2d31 }));
    fl.rotation.x = -Math.PI / 2; fl.position.y = 0.0; es.add(fl);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: 0x14171a }));
    ceil.rotation.x = Math.PI / 2; ceil.position.y = 13.5; es.add(ceil);
    const lm = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (let i = -4; i <= 4; i++) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 30), lm);
      s.rotation.x = Math.PI / 2; s.position.set(i * 3.4, 13.2, 0); es.add(s);
    }
    for (let i = -2; i <= 2; i++) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(14, 0.7), lm);
      w.position.set(0, 5.5, -19.8); es.add(w);
      const w2 = new THREE.Mesh(new THREE.PlaneGeometry(14, 0.7), lm);
      w2.position.set(0, 5.5, 19.8); w2.rotation.y = Math.PI; es.add(w2);
    }
    // warm wall bounce
    const wm = new THREE.Mesh(new THREE.PlaneGeometry(6, 5), new THREE.MeshBasicMaterial({ color: 0x3c352a }));
    wm.position.set(19.8, 5, 0); wm.rotation.y = -Math.PI / 2; es.add(wm);
    const rt = pm.fromScene(es, 0.035);
    scene.environment = rt.texture;
    pm.dispose();
  })();

  /* ---------- roots ---------- */
  K.init();
  const bigFloor = window.KiyoCluster.buildFloor(); scene.add(bigFloor);
  const modeFloor = new THREE.Group(); scene.add(modeFloor);
  (function () {
    const pf = new THREE.Mesh(K.bevelBox(2.3, 0.06, 2.9, { r: 0.05, b: 0.02, seg: 2 }), M.greyPanel);
    pf.position.set(0, -0.03, 0.25); pf.receiveShadow = true; modeFloor.add(pf);
    const tex = K.tex('floorTile').clone(); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(4, 5); tex.needsUpdate = true;
    const top = new THREE.Mesh(new THREE.PlaneGeometry(2.24, 2.84), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.05, envMapIntensity: 0.7 }));
    top.rotation.x = -Math.PI / 2; top.position.set(0, 0.002, 0.25); top.receiveShadow = true; modeFloor.add(top);
  })();
  const clusterRoot = new THREE.Group(); scene.add(clusterRoot);
  const cbRoot = new THREE.Group(); scene.add(cbRoot);
  const chamberRoot = new THREE.Group(); scene.add(chamberRoot);
  cbRoot.add(bmLight); cbRoot.add(heatLight); chamberRoot.add(chBmLight); chamberRoot.add(chHeatLight);

  let clusterState = null, cbState = null, chamberState = null;
  let tween = null;

  function disposeObj(o) {
    o.traverse(function (c) {
      if (c.geometry) c.geometry.dispose();
    });
  }
  function clearGroup(g) {
    for (let i = g.children.length - 1; i >= 0; i--) { const c = g.children[i]; g.remove(c); disposeObj(c); }
  }

  function V() { return window.KiyoCluster.VERSIONS[state.verIndex]; }

  function rebuild() {
    const v = V();
    clearGroup(clusterRoot); clearGroup(cbRoot); clearGroup(chamberRoot);
    clusterState = window.KiyoCluster.build(v); clusterRoot.add(clusterState.group);
    cbState = window.KiyoCb.build(v, { overheadCables: true }); cbRoot.add(cbState.group);
    chamberState = window.KiyoChamber.build(v); chamberRoot.add(chamberState.group);
    // soft contact shadows (AO blobs) so the machines sit firmly on the floor
    if (!K._aoMat) K._aoMat = new THREE.MeshBasicMaterial({ map: K.tex('ao'), transparent: true, opacity: 0.72, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    function aoPlane(parent, w, d, x, z) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), K._aoMat);
      m.rotation.x = -Math.PI / 2; m.position.set(x, 0.007, z); m.renderOrder = 1; parent.add(m); return m;
    }
    aoPlane(clusterRoot, 10.6, 10.6, 0, 0.7);
    aoPlane(cbRoot, 1.95, 2.95, 0.05, 0.42);
    aoPlane(chamberRoot, 2.35, 2.35, 0.0, 0.1);
    cbRoot.rotation.y = 0;
    // top-level part tags
    clusterState.group.traverse(function (c) { /* per-mesh userData set at build */ });
    applyToggles();
    buildChips();
    applyGenUI();
    buildCallouts();
    updateHeader();
  }

  /* ---------- v27: per-generation GEN toggle labels / hidden toggles ---------- */
  function applyGenUI() {
    const G = GEN_V[V().id];
    const t = G && G.toggle;
    ['lvbp', 'hvbp'].forEach(function (k) {
      const def = t ? t[k] : undefined;
      document.querySelectorAll('[data-tgl="' + k + '"]').forEach(function (b) {
        if (t && def === null) { b.style.display = 'none'; return; }
        b.style.display = '';
        if (def) {
          const row = b.closest('.ctrl-row');
          const isCb = row && row.getAttribute('data-formode') === 'cb';
          b.textContent = isCb ? def[1] : def[0];
        }
      });
    });
  }

  /* ---------- toggles ---------- */
  function allGen(objs) {
    const arr = [];
    clusterState.towers.forEach(function (t) { arr.push(t); });
    arr.push(cbState);
    return arr;
  }
  function applyToggles() {
    if (!clusterState) return;
    allGen().forEach(function (o) {
      if (o.genLvbp) o.genLvbp.visible = state.gen === 'lvbp';
      if (o.genHvbp) o.genHvbp.visible = state.gen === 'hvbp';
      if (o.cover) o.cover.visible = state.cover;
    });
    if (chamberState) {
      chamberState.plasma.visible = state.plasma;
      if (chamberState.plasmaLight) chamberState.plasmaLight.intensity = state.plasma ? 1.4 : 0;
      if (chamberState.bmDrawer && chamberState.bmDrawer.hood) chamberState.bmDrawer.hood.visible = false;
    }
    // Bias Match hood: the tier-2 front hatch stays on with the cover ON and is
    // removed when GEN cover is OFF or Bias Match is focused (internals exposed in situ).
    if (cbState && cbState.bmHood) cbState.bmHood.visible = state.cover && state.selected !== 'biasMatch';
    if (cbState && cbState.genRoot) cbState.genRoot.visible = true;
    // v25: C-cover heater hoods swing open on 'CDA 히터 커버' focus, GEN cover OFF, or chamber cutaway
    const cbHeatOpen = (state.mode === 'cb' && (state.selected === 'heaters' || !state.cover)) ? 1 : 0;
    setHeaterOpen(cbState, cbHeatOpen);
    setHeaterOpen(chamberState, state.mode === 'chamber' ? 1 : 0);
    setHeaterOpen(clusterState, 0);
    applyInspect();
    // v24/v25: hide callouts while a part is selected (Bias Match / CDA heater open focus) or in inspect views
    const selHide = state.selected === 'biasMatch' || state.selected === 'heaters';
    const cl = $('callouts');
    if (cl) cl.style.display = (state.mode === 'cb' && state.callouts && !state.inspect && !selHide) ? '' : 'none';
    // v24: gentle interior fill light so the open Bias Match drawer internals read clearly
    if (bmLight) bmLight.intensity = (cbState && cbState.bmHood && !cbState.bmHood.visible && state.mode === 'cb') ? 0.85 : 0;
    if (chBmLight) chBmLight.intensity = (state.mode === 'chamber') ? 0.55 : 0;
    // v25: interior fill light for the open CDA heater cavity
    if (heatLight) heatLight.intensity = cbHeatOpen ? 0.95 : 0;
    if (chHeatLight) chHeatLight.intensity = (state.mode === 'chamber') ? 0.90 : 0;
    controls.autoRotate = state.autoRotate;
    document.querySelectorAll('[data-tgl]').forEach(function (b) {
      const k = b.getAttribute('data-tgl');
      const on = k === 'cover' ? state.cover : k === 'callouts' ? state.callouts : k === 'plasma' ? state.plasma : k === 'rotate' ? state.autoRotate : k === 'lvbp' ? state.gen === 'lvbp' : k === 'hvbp' ? state.gen === 'hvbp' : false;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* ---------- v25: CDA heater hood open/close target (smoothed in animate) ---------- */
  function setHeaterOpen(st, k) {
    if (!st || !st.group) return;
    st.group.traverse(function (o) {
      if (o.userData && o.userData.isCdaHeater) o.userData.openTarget = k;
    });
  }

  /* ---------- v23: per-tier isolation / inspection (standalone part views) ---------- */
  function applyInspect() {
    if (!cbState || !cbState.group) return;
    const ins = state.inspect;
    const byName = function (n) { return cbState.group.getObjectByName(n); };
    const vis = { Tier1_TCPMatch: true, Tier2_TCPCoil: true, Tier3_CbLower: true, LiftRail: true, LowerFrame: true, GEN: true, Neck: true };
    const hide = function (arr) { arr.forEach(function (n) { vis[n] = false; }); };
    if (ins === 'tier1') hide(['Tier2_TCPCoil', 'Tier3_CbLower', 'LiftRail', 'LowerFrame', 'GEN', 'Neck']);
    else if (ins === 'tier2' || ins === 'tier2-cut' || ins === 'tier2-closed') hide(['Tier1_TCPMatch', 'Tier3_CbLower', 'LiftRail', 'LowerFrame', 'GEN', 'Neck']);
    else if (ins === 'tier3') hide(['Tier1_TCPMatch', 'Tier2_TCPCoil', 'LiftRail', 'LowerFrame', 'GEN', 'Neck']);
    else if (ins === 'upper') hide(['LowerFrame', 'GEN', 'Neck']);
    Object.keys(vis).forEach(function (n) { const o = byName(n); if (o) o.visible = vis[n]; });
    const sh = byName('T2_Shell'), fr = byName('T2_Frame'), co = byName('T2_Core');
    if (sh && fr && co) {
      const cut = ins === 'tier2-cut';
      sh.visible = !cut; fr.visible = cut; co.visible = cut;
    }
    if (cbState.bmHood) {
      if (ins === 'tier2' || ins === 'tier2-cut') cbState.bmHood.visible = !!state.inspectHood;
      else if (ins === 'tier2-closed') cbState.bmHood.visible = true;
      else if (ins === 'tier1' || ins === 'tier3' || ins === 'upper') cbState.bmHood.visible = state.cover;
      else cbState.bmHood.visible = state.cover && state.selected !== 'biasMatch' && state.selected !== 'heaters';
    }
    // cutaway: slide the Bias Match drawer forward to reveal the TCP coil core behind it
    if (cbState.bmDrawer && cbState.bmDrawer.group) {
      cbState.bmDrawer.group.position.z = (ins === 'tier2-cut') ? 0.80 : 0.30;
      cbState.bmDrawer.group.position.x = (ins === 'tier2-cut') ? -0.10 : 0;
    }
    // upper-only view: drop the lower lift column / floor pedestal parts
    const llc = cbState.group.getObjectByName('LowerLiftColumn');
    if (llc) llc.visible = (ins !== 'upper');
    // isolated part views float on the dark backdrop (no floor tile / contact-shadow blob)
    if (typeof modeFloor !== 'undefined') modeFloor.visible = (state.mode !== 'cluster') && !ins;
    if (cbRoot) cbRoot.children.forEach(function (ch) { if (ch.isMesh) ch.visible = !ins; });
  }

  const INSPECT_DIRS = {
    tier1: [-0.50, 0.34, 1.0],
    tier2: [-0.92, 0.42, 1.0],
    'tier2-closed': [-0.60, 0.32, 1.0],
    'tier2-cut': [-0.42, 0.72, 1.0],
    tier3: [-0.34, 0.16, 1.0],
    upper: [-0.70, 0.10, 1.0],
    upperRight: [0.72, 0.18, 1.0]
  };

  const INSPECT_BOX = {
    tier1: [-0.54, 1.95, -0.44, 0.44, 2.58, 0.29],
    tier2: [-0.89, 1.49, -0.54, 0.57, 2.02, 0.53],
    'tier2-closed': [-0.89, 1.49, -0.54, 0.57, 2.02, 0.53],
    'tier2-cut': [-0.89, 1.49, -0.54, 0.57, 2.04, 1.04],
    tier3: [-0.54, 0.92, -0.54, 0.66, 1.56, 0.59],
    upper: [-0.90, 0.93, -0.58, 0.60, 2.42, 0.59],
    upperRight: [-0.90, 0.93, -0.58, 0.78, 2.42, 0.59]
  };

  function frameInspect(name, instant) {
    const box = new THREE.Box3();
    const fb = INSPECT_BOX[name];
    if (fb) {
      box.set(new THREE.Vector3(fb[0], fb[1], fb[2]), new THREE.Vector3(fb[3], fb[4], fb[5]));
    } else {
      cbRoot.updateMatrixWorld(true);
      cbState.group.traverse(function (o) {
        if (o.isMesh && o.geometry) {
          let p = o, vis = true;
          while (p && p !== cbRoot) { if (!p.visible) { vis = false; break; } p = p.parent; }
          if (vis) {
            if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
            const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
            box.union(b);
          }
        }
      });
    }
    if (box.isEmpty()) return;
    const ctr = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const D = INSPECT_DIRS[name] || INSPECT_DIRS.upper;
    const dir = new THREE.Vector3(D[0], D[1], D[2]).normalize();
    if (camera.fov !== 30) { camera.fov = 30; camera.updateProjectionMatrix(); }
    const aspect = camera.aspect || 1;
    const vHalf = camera.fov * Math.PI / 360;
    const hHalf = Math.atan(Math.tan(vHalf) * aspect);
    const fwd = dir.clone().negate();
    const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
    const upv = new THREE.Vector3().crossVectors(right, fwd).normalize();
    let wEx = 0, hEx = 0, dEx = 0;
    [[-1, -1, -1], [1, -1, -1], [-1, 1, -1], [1, 1, -1], [-1, -1, 1], [1, -1, 1], [-1, 1, 1], [1, 1, 1]].forEach(function (c) {
      const v = new THREE.Vector3(size.x * c[0] / 2, size.y * c[1] / 2, size.z * c[2] / 2);
      wEx = Math.max(wEx, Math.abs(v.dot(right)));
      hEx = Math.max(hEx, Math.abs(v.dot(upv)));
      dEx = Math.max(dEx, Math.abs(v.dot(dir)));
    });
    const dist = Math.max(hEx / Math.tan(vHalf), wEx / Math.tan(hHalf)) * 1.16 + dEx;
    // shift the framing down a little so the part sits above the bottom dock
    const shift = Math.tan(vHalf) * dist * (window.innerWidth < 1000 ? 0.26 : 0.20);
    const toT = ctr.clone().add(upv.clone().multiplyScalar(-shift));
    const toP = toT.clone().add(dir.clone().multiplyScalar(dist));
    if (instant) { camera.position.copy(toP); controls.target.copy(toT); controls.update(); return; }
    tween = { t0: performance.now(), dur: 420, fp: camera.position.clone(), tp: toP, ft: controls.target.clone(), tt: toT };
  }

  function setInspect(name, opts) {
    opts = opts || {};
    if (name && state.mode !== 'cb') { state.inspect = null; setMode('cb', true); }
    state.inspect = name || null;
    state.inspectHood = !!opts.hood;
    if (name) {
      state.autoRotate = false;
      state.callouts = false;
      $('callouts').style.display = 'none';
      applyToggles();
      frameInspect(name, opts.instant !== false);
    } else {
      $('callouts').style.display = (state.mode === 'cb' && state.callouts) ? '' : 'none';
      applyToggles();
    }
  }

  /* ---------- explode ---------- */
  function applyExplode() {
    if (!chamberState) return;
    const L = chamberState.layers, e = state.explode;
    L.tcp.position.y = 1.05 * e;
    L.coil.position.y = 0.74 * e;
    L.window.position.y = 0.42 * e;
    L.esc.position.y = -0.34 * e;
    L.tmp.position.y = -0.62 * e;
    if (chamberState.plinth) chamberState.plinth.position.y = -0.62 * e;
    if (chamberState.pins) chamberState.pins.forEach(function (p) { p.position.y = p.userData.baseY + 0.16 * e; });
    const el = $('explodeVal'); if (el) el.textContent = Math.round(e * 100) + '%';
  }

  /* ---------- camera presets ---------- */
  const PRESETS = {
    cluster: {
      front: { p: [0, 1.9, -10.4], t: [0, 1.35, 0.35] },
      iso: { p: [4.6, 10.2, -7.6], t: [0.05, 0.6, 0.15] },
      rear: { p: [-5.2, 4.8, 8.8], t: [0, 1.2, 0.9] },
      top: { p: [0.02, 13.8, 0.3], t: [0, 0.4, 0.3] }
    },
    cb: {
      front: { p: [0.06, 1.42, 7.35], t: [0.06, 1.08, 0.3] },
      photo: { p: [-2.54, 3.68, 5.46], t: [0.00, 1.16, 0.44] },
      iso: { p: [-2.78, 3.90, 5.85], t: [0.00, 1.05, 0.35] },
      top: { p: [0.03, 8.10, 1.06], t: [0, 0.85, 0.3] },
      bias: { p: [0.52, 1.98, 1.76], t: [0.000, 1.700, 0.320] },
      heater: { p: [-1.51, 2.03, -0.54], t: [-0.575, 1.79, -0.285] },
      gen: { p: [-1.28, 0.94, 2.52], t: [-0.34, 0.30, 0.95] },
      tcp: { p: [1.62, 3.02, 4.52], t: [0.02, 1.82, 0.30] },
      tmp: { p: [0.52, 0.98, 2.95], t: [0.06, 0.500, 0.09] },
      cm: { p: [-1.75, 2.05, 3.6], t: [-0.02, 0.98, 0.05] }
    },
    chamber: {
      iso: { p: [2.15, 2.2, 3.05], t: [0.05, 1.15, 0] },
      front: { p: [0.0, 1.62, 3.65], t: [0.05, 1.15, 0] },
      top: { p: [0.02, 5.5, 0.75], t: [0, 1.0, 0] }
    }
  };
  const CAM_LABELS = {
    cluster: [['front', '정면'], ['iso', '등각'], ['rear', '후면'], ['top', '상단']],
    cb: [['photo', '현장 각도'], ['front', '정면'], ['tcp', 'TCP·Bias·Heater'], ['iso', '도면 각도'], ['top', '상단']],
    chamber: [['iso', '등각'], ['front', '정면'], ['top', '상단']]
  };

  function framePreset(name, instant) {
    const P = PRESETS[state.mode][name]; if (!P) return;
    const wantFov = state.mode === 'cb' ? 34 : 42;
    if (camera.fov !== wantFov) { camera.fov = wantFov; camera.updateProjectionMatrix(); }
    const aspect = camera.aspect || 1;
    let k = 1;
    if (aspect < 0.9) k = 1 + (0.9 - aspect) * 1.15;   // pull back on portrait phones
    if (state.mode === 'cluster' && aspect < 0.9) k = 1 + (0.9 - aspect) * 1.65;
    // v29: the 30°/-30° PM towers pushed the top-down footprint wider — pull back a bit more on portrait
    if (state.mode === 'cluster' && name === 'top' && aspect < 0.9) k *= 1.15;
    const toP = new THREE.Vector3(P.p[0], P.p[1], P.p[2]);
    const toT = new THREE.Vector3(P.t[0], P.t[1], P.t[2]);
    const off = toP.clone().sub(toT).multiplyScalar(k);
    toP.copy(toT).add(off);
    if (instant) { camera.position.copy(toP); controls.target.copy(toT); controls.update(); return; }
    tween = { t0: performance.now(), dur: 650, fp: camera.position.clone(), tp: toP, ft: controls.target.clone(), tt: toT };
  }

  function buildCamBar() {
    const bar = $('camBar'); bar.innerHTML = '';
    CAM_LABELS[state.mode].forEach(function (c) {
      const b = document.createElement('button'); b.textContent = c[1]; b.setAttribute('data-cam', c[0]);
      b.addEventListener('click', function () {
        state.autoRotate = false;
        if (state.inspect) { state.inspect = null; state.inspectHood = false; state.callouts = true; $('callouts').style.display = (state.mode === 'cb' && state.selected !== 'biasMatch') ? '' : 'none'; }
        applyToggles(); framePreset(c[0]);
      });
      bar.appendChild(b);
    });
    const r = document.createElement('button'); r.textContent = '⟳ 회전'; r.setAttribute('data-tgl', 'rotate');
    r.addEventListener('click', function () { state.autoRotate = !state.autoRotate; applyToggles(); });
    bar.appendChild(r);
  }

  /* ---------- modes ---------- */
  function setMode(mode, instant) {
    state.mode = mode;
    if (state.inspect) { state.inspect = null; state.inspectHood = false; }
    camera.fov = mode === 'cb' ? 34 : 42; camera.updateProjectionMatrix();
    clusterRoot.visible = mode === 'cluster';
    cbRoot.visible = mode === 'cb';
    chamberRoot.visible = mode === 'chamber';
    bigFloor.visible = mode === 'cluster';
    modeFloor.visible = mode !== 'cluster';
    document.querySelectorAll('[data-mode]').forEach(function (b) {
      const on = b.getAttribute('data-mode') === mode; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    document.querySelectorAll('.ctrl-row').forEach(function (r) { r.hidden = r.getAttribute('data-formode') !== mode; });
    $('callouts').style.display = (mode === 'cb' && state.callouts) ? '' : 'none';
    lightRig.rotation.y = mode === 'cluster' ? 0 : Math.PI;
    state.selected = null; hideSheet();
    buildCamBar(); buildChips();
    framePreset(mode === 'cluster' ? 'iso' : (mode === 'cb' ? 'photo' : 'iso'), instant);
  }

  /* ---------- version strip / header ---------- */
  function buildVersionStrip() {
    const strip = $('verStrip'); strip.innerHTML = '';
    window.KiyoCluster.VERSIONS.forEach(function (v, i) {
      const b = document.createElement('button'); b.className = 'ver' + (i === state.verIndex ? ' on' : '');
      b.innerHTML = '<b>' + v.chip + '</b><span>' + v.sub + '</span>';
      b.addEventListener('click', function () {
        if (state.verIndex === i) return;
        state.verIndex = i;
        // v27: jump to the version's default generator and close any open part sheet
        state.gen = v.gen || 'lvbp'; state.selected = null; $('sheet').hidden = true;
        rebuild(); buildVersionStrip();
        if (!$('infoSheet').hidden) fillInfo();
      });
      strip.appendChild(b);
    });
  }
  function updateHeader() {
    const v = V();
    $('verLine').textContent = v.name + ' · ' + v.era;
  }

  /* ---------- callouts (Cb precision mode) ---------- */
  let calloutEls = [];
  function buildCallouts() {
    const box = $('callouts'); box.innerHTML = ''; calloutEls = [];
    if (!cbState || !cbState.callouts) return;
    cbState.callouts.forEach(function (c) {
      const d = document.createElement('div'); d.className = 'callout' + (c.left ? ' left' : '');
      d.innerHTML = '<em></em><div><b>' + c.t + '</b><span>' + c.s + '</span></div>';
      box.appendChild(d);
      calloutEls.push({ el: d, anchor: new THREE.Vector3(c.p[0], c.p[1], c.p[2]), left: !!c.left });
    });
  }
  const _v = new THREE.Vector3();
  function updateCallouts() {
    if (state.mode !== 'cb' || !state.callouts) return;
    const w = renderer.domElement.clientWidth, h = renderer.domElement.clientHeight;
    calloutEls.forEach(function (c) {
      _v.copy(c.anchor).project(camera);
      const sx = (_v.x * 0.5 + 0.5) * w, sy = (-_v.y * 0.5 + 0.5) * h;
      const vis = _v.z < 1 && sx > -40 && sx < w + 40 && sy > -20 && sy < h + 20;
      c.el.style.display = vis ? '' : 'none';
      c.el.style.transform = 'translate(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px)';
      if (c.left) c.el.classList.toggle('rt', sx < Math.min(230, w * 0.46));
    });
  }

  /* ---------- part chips ---------- */
  const CHIPS = {
    cluster: [['efem', 'EFEM'], ['loadport', 'Load Port'], ['foup', 'FOUP'], ['loadlock', 'Load Lock'], ['vtm', 'VTM'], ['acRack', 'AC 랙'], ['cb', 'Cb 챔버'], ['tcpMatch', 'TCP Match'], ['biasMatch', 'Bias Match'], ['genCover', 'GEN Cover'], ['lvbp', 'LVBP'], ['hvbp', 'HVBP'], ['liftRail', '리프트 레일']],
    cb: [['tcpMatch', 'TCP Match'], ['cb', 'Cb 3-Stack'], ['biasMatch', 'Bias Match'], ['heaters', 'CDA 히터 커버'], ['genCover', 'GEN Cover'], ['lvbp', 'LVBP'], ['hvbp', 'HVBP'], ['liftRail', '리프트 레일'], ['turbopump', 'TGV + TMP'], ['manometers', 'CM1·2·3']],
    chamber: [['tcpCoil', 'TCP 코일'], ['window', '유전체 윈도우'], ['injector', '가스 인젝터'], ['plasma', '플라즈마'], ['esc', 'ESC'], ['edgering', '에지링'], ['wafer', '웨이퍼'], ['lifpin', 'Lift Pin'], ['apc', 'APC 밸브'], ['tmp', 'TMP'], ['biasMatch', 'Bias Match'], ['chamber', '챔버 바디']]
  };
  function buildChips() {
    const box = $('partChips'); box.innerHTML = '';
    const G = GEN_V[V().id];
    (CHIPS[state.mode] || []).forEach(function (c) {
      let lab = c[1];
      if (G && G.chip && G.chip[c[0]] !== undefined) {
        if (G.chip[c[0]] === null) return;   // this generation has no such generator
        lab = G.chip[c[0]];
      }
      const b = document.createElement('button'); b.className = 'chip' + (state.selected === c[0] ? ' on' : ''); b.textContent = lab;
      b.dataset.part = c[0];
      b.addEventListener('click', function () {
        showPart(c[0]);
        // Bias Match / CDA heater chip: dedicated close-up focus (internals exposed)
        if ((c[0] === 'biasMatch' || c[0] === 'heaters') && state.mode === 'cb') focusSelected();
        // v26: GEN cover / LVBP / HVBP chip: dedicated GEN cart close-up
        if ((c[0] === 'genCover' || c[0] === 'lvbp' || c[0] === 'hvbp') && state.mode === 'cb') focusGen();
        // v38/v40: TGV + TMP chip: dedicated lower-stack (TGV · TMP · foreline) close-up
        if (c[0] === 'turbopump' && state.mode === 'cb') focusSelected();
        // v44: CM1·2·3 chip: wide 3/4 view of the distributed CM1 (left) · CM2 (right) · CM3 (foreline) manometers
        if (c[0] === 'manometers' && state.mode === 'cb') focusSelected();
      });
      box.appendChild(b);
    });
  }

  /* ---------- inspector sheet ---------- */
  function showPart(id) {
    const p = partInfo(id); if (!p) return;
    state.selected = id;
    document.querySelectorAll('.chip').forEach(function (b) { b.classList.toggle('on', b.dataset.part === id); });
    $('sheetTag').textContent = p.tag || ''; $('sheetKo').textContent = p.ko; $('sheetEn').textContent = p.en;
    $('sheetRole').textContent = p.role;
    const sp = $('sheetSpecs'); sp.innerHTML = '';
    (p.specs || []).forEach(function (s) { const d = document.createElement('div'); d.innerHTML = '<span>' + s[0] + '</span><b>' + s[1] + '</b>'; sp.appendChild(d); });
    $('sheet').hidden = false;
    applyToggles();
  }
  function hideSheet() { $('sheet').hidden = true; state.selected = null; applyToggles(); }
  $('sheetClose').addEventListener('click', hideSheet);
  $('btnDeselect').addEventListener('click', hideSheet);
  function focusSelected() {
    if (!state.selected) return;
    // dedicated close-up for the Bias Match drawer in Cb mode
    if (state.mode === 'cb' && state.selected === 'biasMatch') {
      const P = PRESETS.cb.bias, aspect = camera.aspect || 1;
      let k = 1; if (aspect < 0.9) k = 1 + (0.9 - aspect) * 1.15;
      const toT = new THREE.Vector3(P.t[0], P.t[1], P.t[2]);
      const toP = new THREE.Vector3(P.p[0], P.p[1], P.p[2]);
      const off = toP.clone().sub(toT).multiplyScalar(k);
      toP.copy(toT).add(off);
      tween = { t0: performance.now(), dur: 650, fp: camera.position.clone(), tp: toP, ft: controls.target.clone(), tt: toT };
      return;
    }
    // v25: dedicated close-up for the open C-cover CDA heater on the left tier-2 side wall
    if (state.mode === 'cb' && state.selected === 'heaters') {
      const P = PRESETS.cb.heater, aspect = camera.aspect || 1;
      let k = 1; if (aspect < 0.9) k = 1 + (0.9 - aspect) * 1.15;
      const toT = new THREE.Vector3(P.t[0], P.t[1], P.t[2]);
      const toP = new THREE.Vector3(P.p[0], P.p[1], P.p[2]);
      const off = toP.clone().sub(toT).multiplyScalar(k);
      toP.copy(toT).add(off);
      tween = { t0: performance.now(), dur: 650, fp: camera.position.clone(), tp: toP, ft: controls.target.clone(), tt: toT };
      return;
    }
    // v26: dedicated close-up for the GEN cart (cover + casters / LVBP / HVBP internals)
    if (state.mode === 'cb' && (state.selected === 'genCover' || state.selected === 'lvbp' || state.selected === 'hvbp')) { focusGen(); return; }
    // v38/v40: dedicated close-up for the lower stack (VAT TGV · Edwards STP TMP · MKS-jacket foreline · gauges)
    if (state.mode === 'cb' && state.selected === 'turbopump') {
      const P = PRESETS.cb.tmp, aspect = camera.aspect || 1;
      let k = 1; if (aspect < 0.9) k = 1 + (0.9 - aspect) * 1.15;
      const toT = new THREE.Vector3(P.t[0], P.t[1], P.t[2]);
      const toP = new THREE.Vector3(P.p[0], P.p[1], P.p[2]);
      const off = toP.clone().sub(toT).multiplyScalar(k);
      toP.copy(toT).add(off);
      tween = { t0: performance.now(), dur: 650, fp: camera.position.clone(), tp: toP, ft: controls.target.clone(), tt: toT };
      return;
    }
    // v44: wide 3/4 view for the distributed CM1 (L3) · CM2 (R3) · CM3 (foreline) capacitance manometers
    if (state.mode === 'cb' && state.selected === 'manometers') {
      const P = PRESETS.cb.cm, aspect = camera.aspect || 1;
      let k = 1; if (aspect < 0.9) k = 1 + (0.9 - aspect) * 1.15;
      const toT = new THREE.Vector3(P.t[0], P.t[1], P.t[2]);
      const toP = new THREE.Vector3(P.p[0], P.p[1], P.p[2]);
      const off = toP.clone().sub(toT).multiplyScalar(k);
      toP.copy(toT).add(off);
      tween = { t0: performance.now(), dur: 650, fp: camera.position.clone(), tp: toP, ft: controls.target.clone(), tt: toT };
      return;
    }
    // generic focus: union bounding box of every mesh tagged with the selected part
    const root = state.mode === 'cluster' ? clusterRoot : state.mode === 'cb' ? cbRoot : chamberRoot;
    const box = new THREE.Box3(); let found = false;
    root.updateMatrixWorld(true);
    root.traverse(function (c) {
      if (c.isMesh && c.userData.part === state.selected && c.visible) {
        let vis = true, p = c; while (p && p !== root) { if (!p.visible) { vis = false; break; } p = p.parent; }
        if (vis) { box.expandByObject(c); found = true; }
      }
    });
    if (!found) return;
    const ctr = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3()).length();
    const dist = Math.max(1.0, size * 1.55);
    const dir = camera.position.clone().sub(controls.target).normalize();
    const tp = ctr.clone().add(dir.clone().multiplyScalar(dist));
    // lift the object into the upper part of the screen (the inspector sheet sits low-centre)
    const fwd = ctr.clone().sub(tp).normalize();
    const upW = new THREE.Vector3(0, 1, 0);
    const camUp = upW.clone().sub(fwd.clone().multiplyScalar(fwd.dot(upW)));
    if (camUp.lengthSq() > 1e-4) {
      camUp.normalize();
      const halfH = dist * Math.tan((camera.fov * Math.PI / 180) / 2);
      const shiftK = window.innerWidth < 1000 ? 0.34 : 0.10;
      ctr.add(camUp.multiplyScalar(-halfH * shiftK));
    }
    tween = { t0: performance.now(), dur: 600, fp: camera.position.clone(), tp: tp, ft: controls.target.clone(), tt: ctr };
  }
  function focusGen() {
    const P = (cbState && cbState.genFocus) || PRESETS.cb.gen, aspect = camera.aspect || 1;
    let k = 1; if (aspect < 0.9) k = 1 + (0.9 - aspect) * 1.15;
    const toT = new THREE.Vector3(P.t[0], P.t[1], P.t[2]);
    const toP = new THREE.Vector3(P.p[0], P.p[1], P.p[2]);
    const off = toP.clone().sub(toT).multiplyScalar(k);
    toP.copy(toT).add(off);
    tween = { t0: performance.now(), dur: 650, fp: camera.position.clone(), tp: toP, ft: controls.target.clone(), tt: toT };
  }
  $('btnFocus').addEventListener('click', focusSelected);

  /* ---------- info sheet ---------- */
  function fillInfo() {
    const v = V();
    $('infoEra').textContent = v.era; $('infoName').textContent = v.name; $('infoEn').textContent = v.chip + ' · ' + v.model;
    $('infoSummary').textContent = v.blurb;
    $('infoKv').innerHTML = '';
    [['플랫폼', v.model], ['PM 챔버', '×' + v.pmAngles.length], ['로드포트', '×' + v.lp], ['시그널 타워', v.tower + '색'], ['대표 GEN', (GEN_V[v.id] && GEN_V[v.id].genName) || (state.gen === 'lvbp' ? 'LVBP (AE Apex 1513)' : 'HVBP (Lam RF Gen)')], ['외관 포인트', v.accentHex]].forEach(function (kv) {
      const d = document.createElement('div'); d.innerHTML = '<span>' + kv[0] + '</span><b>' + kv[1] + '</b>'; $('infoKv').appendChild(d);
    });
    $('infoTags').innerHTML = v.apps.map(function (a) { return '<span>' + a + '</span>'; }).join('');
    $('infoSig').innerHTML = v.sig.map(function (s) { return '<li>' + s + '</li>'; }).join('');
    $('infoSamsung').textContent = v.samsung;
  }
  $('btnInfo').addEventListener('click', function () { fillInfo(); $('infoSheet').hidden = false; });
  $('infoClose').addEventListener('click', function () { $('infoSheet').hidden = true; });

  /* ---------- pointer picking ---------- */
  const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
  let down = { x: 0, y: 0, t: 0 };
  canvas.addEventListener('pointerdown', function (e) { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  canvas.addEventListener('pointerup', function (e) {
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (dx * dx + dy * dy > 49 || performance.now() - down.t > 600) return;
    const rect = canvas.getBoundingClientRect();
    ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    ray.setFromCamera(ndc, camera);
    const root = state.mode === 'cluster' ? clusterRoot : state.mode === 'cb' ? cbRoot : chamberRoot;
    const hits = ray.intersectObjects(root.children, true);
    for (let i = 0; i < hits.length; i++) {
      const o = hits[i].object;
      if (o.userData && o.userData.part && PARTS[o.userData.part]) {
        // ignore hidden cover etc.
        if (state.mode === 'cluster' && (o.userData.part === 'genCover' || o.userData.part === 'lvbp' || o.userData.part === 'hvbp') && !state.cover && o.userData.part === 'genCover') continue;
        showPart(o.userData.part); return;
      }
    }
  });

  /* ---------- UI wiring ---------- */
  document.querySelectorAll('[data-mode]').forEach(function (b) { b.addEventListener('click', function () { setMode(b.getAttribute('data-mode')); }); });
  document.querySelectorAll('[data-tgl]').forEach(function (b) {
    b.addEventListener('click', function () {
      const k = b.getAttribute('data-tgl');
      if (k === 'cover') state.cover = !state.cover;
      else if (k === 'callouts') state.callouts = !state.callouts;
      else if (k === 'plasma') state.plasma = !state.plasma;
      else if (k === 'rotate') state.autoRotate = !state.autoRotate;
      else if (k === 'lvbp') state.gen = 'lvbp';
      else if (k === 'hvbp') state.gen = 'hvbp';
      applyToggles();
      $('callouts').style.display = (state.mode === 'cb' && state.callouts && !state.inspect && state.selected !== 'biasMatch' && state.selected !== 'heaters') ? '' : 'none';
    });
  });
  const ex = $('explode');
  if (ex) ex.addEventListener('input', function () { state.explode = parseFloat(ex.value) / 100; applyExplode(); });

  /* ---------- resize ---------- */
  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);

  /* ---------- loop ---------- */
  const clock = new THREE.Clock();
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function animate() {
    requestAnimationFrame(animate);
    const dt = clock.getDelta(), t = clock.elapsedTime;
    if (tween) {
      const k = Math.min(1, (performance.now() - tween.t0) / tween.dur), e = ease(k);
      camera.position.lerpVectors(tween.fp, tween.tp, e);
      controls.target.lerpVectors(tween.ft, tween.tt, e);
      if (k >= 1) tween = null;
    }
    // plasma flicker
    if (chamberState && chamberState.plasma.visible) {
      const p = 0.82 + 0.18 * Math.sin(t * 9.0) * Math.sin(t * 3.1);
      chamberState.plasmaMats[0].opacity = 0.5 * p;
      chamberState.plasmaMats[1].opacity = 0.42 * (1.6 - p * 0.8);
      chamberState.plasmaMats[2].opacity = 0.8 * p;
      chamberState.plasmaMats[3].opacity = 0.72 * p;
      chamberState.plasma.children[0].scale.setScalar(0.97 + 0.05 * p);
      if (chamberState.plasmaLight) chamberState.plasmaLight.intensity = 1.3 * p;
    }
    // v25: smooth C-cover hinge swing (CDA heater hoods)
    [cbState, chamberState, clusterState].forEach(function (st) {
      if (!st || !st.group) return;
      st.group.traverse(function (o) {
        const u = o.userData;
        if (u && u.isCdaHeater && u.coverPivot) {
          const tgt = u.openTarget || 0;
          u.openK += (tgt - u.openK) * Math.min(1, dt * 9);
          if (Math.abs(tgt - u.openK) < 0.002) u.openK = tgt;
          u.coverPivot.rotation.y = u.openAngle * u.openK;
        }
      });
    });
    controls.update();
    updateCallouts();
    renderer.render(scene, camera);
  }

  /* ---------- boot ---------- */
  window.addEventListener('error', function (e) { const f = $('fatal'); if (f) { f.hidden = false; f.textContent = '오류: ' + (e.message || e.error); } });
  resize();
  rebuild();
  buildVersionStrip();
  setMode('cluster', true);
  applyExplode();
  animate();
  window.__kiyo = { state: state, scene: scene, camera: camera, renderer: renderer, controls: controls, setMode: setMode, framePreset: framePreset, rebuild: rebuild, applyToggles: applyToggles, applyExplode: applyExplode, showPart: showPart, V: V, setInspect: setInspect, frameInspect: frameInspect };
  // ?inspect=tier1 | tier2 | tier2-cut | tier2-closed | tier3 | upper (standalone part views)
  // QA hooks (v40): ?mode=cb|cluster|chamber  ?sel=<partId> (opens part sheet / focus)
  //   ?cam=px,py,pz,tx,ty,tz (explicit camera + target, for review screenshots)
  try {
    const qs = new URLSearchParams(window.location.search);
    const insp = qs.get('inspect');
    if (insp) { setMode('cb', true); setInspect(insp, { hood: qs.get('hood') === '1', instant: true }); }
    const qm = qs.get('mode');
    if (qm === 'cb' || qm === 'cluster' || qm === 'chamber') setMode(qm, true);
    const qsel = qs.get('sel');
    if (qsel && PARTS[qsel]) { showPart(qsel); if (state.mode === 'cb' && (qsel === 'turbopump' || qsel === 'manometers') && !qs.get('cam')) focusSelected(); }
    const qcam = qs.get('cam');
    if (qcam) {
      const a = qcam.split(',').map(Number);
      if (a.length === 6 && a.every(function (x) { return isFinite(x); })) {
        camera.position.set(a[0], a[1], a[2]); controls.target.set(a[3], a[4], a[5]); controls.update();
      }
    }
  } catch (e) {}
})();
