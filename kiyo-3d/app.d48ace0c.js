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
    efem: { ko: 'EFEM (Equipment Front End Module)', en: 'Atmospheric wafer-handling front-end module', role: 'FOUP의 300 mm 웨이퍼를 대기압에서 꺼내 정렬한 뒤 로드락으로 넘겨주는 전면 반송 모듈. 클린 공기 순환과 ATM 로봇 이송을 담당한다.', specs: [['역할', 'FOUP ↔ 로드락 웨이퍼 반송'], ['구성', 'ATM 로봇 + Aligner + FFU'], ['로드포트', '3기(Kiyo~F) / 4기(G·GX)']], tag: 'Cluster' },
    loadport: { ko: 'Load Port (FOUP 도킹 스테이션)', en: 'FOUP load port / docking stage', role: 'FOUP을 도킹해 도어를 열고 웨이퍼 슬롯을 맵핑하는 로딩 스테이션. FOUP과 장비 사이의 웨이퍼 투입 인터페이스다.', specs: [['수량', '3기(Kiyo~F) / 4기(G·GX)'], ['기능', 'FOUP 도킹·도어 오픈·슬롯 매핑'], ['통신', 'SEMI E47.1 / E84']], tag: 'EFEM' },
    foup: { ko: 'FOUP (300 mm 웨이퍼 캐리어)', en: 'Front Opening Unified Pod — 25 wafers', role: '300 mm 웨이퍼 25매(1 Lot)를 밀폐 상태로 반송하는 캐리어. N2 퍼지로 내부를 청정하게 유지한다.', specs: [['용량', '25매 (1 Lot)'], ['웨이퍼', '300 mm'], ['환경', 'N2 퍼지']], tag: 'EFEM' },
    gui: { ko: '오퍼레이터 HMI 콘솔 (터치스크린 · 키보드)', en: 'Operator HMI console', role: '레시피 선택, 장비 상태, 알람을 확인하고 조작하는 오퍼레이터용 HMI 콘솔.', specs: [['화면', '컬러 터치 HMI'], ['입력', '터치 + 키보드'], ['위치', 'EFEM 좌측 콘솔']], tag: 'Control' },
    emo: { ko: 'EMO (비상정지)', en: 'Emergency Off — red mushroom button', role: '비상 시 RF·구동 전원을 즉시 차단해 장비와 작업자를 보호하는 비상정지 스위치.', specs: [['형식', 'Push-lock 머시룸 버튼'], ['위치', 'EFEM 좌측 상단'], ['회로', 'Safety relay']], tag: 'Safety' },
    loadlock: { ko: 'Load Lock A / B', en: 'Vacuum load-lock chambers ×2', role: '대기압 EFEM과 진공 VTM 사이에서 웨이퍼를 중계하는 진공 버퍼 챔버. VTM을 대기로 열지 않고 웨이퍼를 넣고 뺄 수 있게 한다.', specs: [['수량', '2기 (LL-A / LL-B)'], ['기능', '대기압 ↔ 진공 웨이퍼 중계'], ['밸브', '슬릿 밸브 + 게이트 밸브']], tag: 'Cluster' },
    vtm: { ko: 'VTM (Vacuum Transfer Module)', en: 'Vacuum transfer chamber with central robot', role: '진공 상태에서 중앙 로봇이 로드락과 각 PM 사이로 웨이퍼를 이송하는 클러스터의 중심 챔버.', specs: [['기능', '진공 웨이퍼 이송·분배'], ['로봇', '중앙 듀얼 엔드이펙터'], ['연결', 'LL 2면 + PM 4면(4-PM) / 6면(G·GX)']], tag: 'Cluster' },
    acRack: { ko: 'AC Rack (배전·제어 캐비닛)', en: 'AC distribution & control rack', role: '클러스터 각부에 AC 전원과 제어 신호를 공급·차단하는 배전·제어 캐비닛.', specs: [['역할', 'AC 배전·제어'], ['구성', '메인/서브 차단기 + 상태 LED + 콘솔'], ['위치', 'EFEM 좌측 옆면']], tag: 'Cluster' },
    cb: { ko: 'Cb (3-Stack Chamber)', en: 'Kiyo process chamber 3-tier cover stack', role: 'TCP 식각 챔버 상부의 3단 적층 구조. TCP 소스 정합, TCP 코일, 챔버 상부 커버를 단계별로 수납한다.', specs: [['구성', 'TCP Match → TCP Coil Box → Cb 하부 커버'], ['기능', 'TCP 소스·챔버 상부·진공 포트 수납'], ['하부', 'TGV·TMP·포라인 + GEN 커버']], tag: 'Cb' },
    tcpMatch: { ko: 'TCP Match', en: 'TCP source RF matching network', role: 'TCP 소스 RF(13.56 MHz)와 TCP 코일 사이의 임피던스를 자동 정합해 반사 전력을 최소화하는 매처.', specs: [['기능', 'TCP 소스 RF 자동 정합'], ['주파수', '13.56 MHz'], ['위치', 'Cb 3단 스택 최상단']], tag: 'Cb' },
    biasMatch: { ko: 'Bias Match (Lam 832-038915-101)', en: 'Bias RF matching network', role: 'ESC(하부 전극)로 공급되는 바이어스 RF의 임피던스를 자동으로 정합해, 웨이퍼에 입사하는 이온 에너지를 제어하는 매처.', specs: [['기능', '바이어스 RF 자동 정합'], ['파트 번호', 'Lam 832-038915-101'], ['위치', 'TCP Coil Box 전면 베이']], tag: 'Cb' },
    heaters: { ko: 'CDA 히터 (내장형)', en: 'Built-in CDA heater with hinged cover', role: '청정 건조 공기(CDA)를 가열해 퍼지·공압 계통에 공급하는 인라인 히터로, 온도 유지와 부산물 응축 방지를 돕는다.', specs: [['기능', 'CDA 가열 공급'], ['구성', '히터 코어 ×2 + ∪자형 커버'], ['위치', 'TCP Coil Box 좌·우 옆면']], tag: 'Cb' },
    genCover: { ko: 'GEN Cover (제너레이터 커버)', en: 'Bias RF generator bay cover', role: 'Cb 하부의 바이어스 RF 제너레이터(LVBP/HVBP)를 수납·보호·냉각하는 제너레이터 커버.', specs: [['역할', 'Bias RF 제너레이터 수납·보호·냉각'], ['내부', 'LVBP(Apex 1513) / HVBP(Paramount 3013)'], ['형식', '세대별 카트/섀시 커버']], tag: 'GEN' },
    lvbp: { ko: 'GEN · LVBP (Low Power Bias RF Generator)', en: 'Advanced Energy Apex 1513 / Lam 660-032596-014', role: 'ESC로 비교적 낮은 전력의 바이어스 RF(1.5 kW · 13.56 MHz)를 공급해 이온 에너지를 제어하는 저전력 바이어스 RF 제너레이터.', specs: [['모델', 'Advanced Energy Apex 1513'], ['Lam P/N', '660-032596-014'], ['출력', '1.5 kW · 13.56 MHz'], ['전원', '208 V 3상']], tag: 'GEN' },
    hvbp: { ko: 'GEN · HVBP (High Power Bias RF Generator)', en: 'Advanced Energy Paramount 3013 / Lam 660-078399-105', role: 'ESC로 고전력 바이어스 RF(3 kW · 13.56 MHz)를 공급해 더 높은 이온 에너지가 필요한 공정을 지원하는 RF 제너레이터.', specs: [['모델', 'Advanced Energy Paramount 3013'], ['Lam P/N', '660-078399-105'], ['출력', '3 kW · 13.56 MHz'], ['전원', '208 V 3상']], tag: 'GEN' },
    liftRail: { ko: '수직 리프트 레일', en: 'Vertical lift rail / cover lift mechanism', role: '무거운 상부 커버·챔버 어셈블리를 수직으로 승강시켜 정비 접근을 돕는 리프트 장치.', specs: [['기능', '상부 커버/어셈블리 승강'], ['구성', '가이드·마스트·구동부·캐리지'], ['위치', 'Cb 우측 앞 모서리']], tag: 'Cb' },
    tcpCoil: { ko: 'TCP 코일 (동심 이중 코일)', en: 'Transformer Coupled Plasma (TCP) source coil', role: '유전체 윈도우 위에서 RF를 유도 결합해 고밀도 플라즈마를 만드는 Lam TCP 소스 코일. 내·외측 코일로 방사형 균일도를 튜닝한다.', specs: [['방식', 'TCP 유도 결합'], ['주파수', '13.56 MHz'], ['구조', '내측 + 외측 동심 코일']], tag: 'Chamber' },
    window: { ko: '유전체 윈도우', en: 'Dielectric window', role: 'TCP 코일과 진공 챔버를 분리하면서 RF 에너지를 플라즈마로 투과시키는 유전체 창.', specs: [['재질', 'Al₂O₃ / Quartz'], ['역할', 'RF 투과 + 진공 경계'], ['위치', 'TCP 코일 하부']], tag: 'Chamber' },
    injector: { ko: '가스 인젝터 (Center + Edge)', en: 'Multi-zone gas injector', role: '공정 가스를 챔버로 균일하게 공급하는 다구역 인젝터. Center/Edge 유량 제어로 웨이퍼 반경 방향 분포를 보정한다.', specs: [['구역', 'Center / Edge 독립 제어'], ['가스', 'Cl₂ · HBr · SF₆ · CF₄ · O₂ · Ar 등'], ['유량 제어', 'MFC']], tag: 'Chamber' },
    plasma: { ko: '플라즈마 (TCP 유도 결합)', en: 'High-density inductively coupled plasma', role: 'TCP 코일의 유도 결합 RF로 형성되는 고밀도 플라즈마. 이온·라디칼이 웨이퍼 표면을 선택적으로 식각한다.', specs: [['방전', 'TCP 유도 결합 고밀도 플라즈마'], ['압력', 'mTorr 급 저압'], ['역할', '이온·라디칼 생성 → 선택적 식각']], tag: 'Chamber' },
    esc: { ko: 'ESC (정전 척)', en: 'Electrostatic chuck (multi-zone)', role: '정전력으로 웨이퍼를 고정하고 구역별 온도를 제어하는 정전 척. 바이어스 RF가 인가되는 하부 전극 역할도 한다.', specs: [['기능', '정전 척킹 · 구역별 온도 제어'], ['존', '4-zone (모델 기준)'], ['전기', '바이어스 RF 인가 (하부 전극)']], tag: 'Chamber' },
    wafer: { ko: '300 mm 실리콘 웨이퍼', en: '300 mm silicon wafer', role: '식각 공정이 진행되는 300 mm 실리콘 기판.', specs: [['크기', '300 mm'], ['두께', '775 µm'], ['반송', '진공 로봇 + Lift Pin']], tag: 'Chamber' },
    edgering: { ko: '에지링 (포커스 링)', en: 'Focus / edge ring', role: '웨이퍼 가장자리의 플라즈마 시스를 평탄하게 유지해 에지 다이 수율을 높이는 소모성 포커스 링.', specs: [['역할', '에지 시스 평탄화'], ['재질', 'Si / 쿼츠 등'], ['관련 기술', 'Lam Corvus™ plasma sheath tuning']], tag: 'Chamber' },
    lifpin: { ko: 'Lift Pin ×3', en: 'Wafer lift pins', role: '웨이퍼를 ESC에서 들어 올려 진공 로봇과 주고받게 하는 세라믹 리프트 핀 3개.', specs: [['수량', '3개'], ['재질', '세라믹'], ['역할', '웨이퍼 승하강']], tag: 'Chamber' },
    apc: { ko: 'APC 밸브 (TGV · 펜듈럼 스로틀 게이트 밸브)', en: 'Automatic pressure control — pendulum throttle gate valve', role: '챔버와 TMP 사이에서 밸브 개도를 조절해 배기 컨덕턴스를 바꾸고, 챔버 압력을 공정 설정값으로 유지하는 자동 압력 제어 밸브.', specs: [['형식', 'VAT 펜듈럼 스로틀·아이솔레이션 (TGV)'], ['기능', '챔버 압력 자동 제어'], ['구동', '스텝퍼 모터 + 공압 실링']], tag: 'Chamber' },
    tmp: { ko: 'TMP (터보분자펌프)', en: 'Edwards STP-iXA3306C magnetically levitated turbomolecular pump', role: '챔버를 고진공으로 배기하는 마그네틱 베어링 터보분자펌프(Edwards STP-iXA3306C).', specs: [['모델', 'Edwards STP-iXA3306C'], ['방식', '마그네틱 베어링 TMP'], ['배기속도', '3,200 L/s (N₂)'], ['회전수', '27,700 rpm']], tag: 'Chamber' },
    chamber: { ko: '프로세스 챔버 바디', en: 'Process chamber body', role: 'TCP 소스와 ESC가 만나 플라즈마 식각이 일어나는 진공 챔버. 대칭형 설계로 웨이퍼 전면 균일도와 반복성을 확보한다.', specs: [['재질', '양극산화 Al + Y₂O₃ 라이너'], ['구조', '대칭형 챔버'], ['압력', 'mTorr 급 저압 플라즈마']], tag: 'Chamber' },
    pipe: { ko: '보온 배관 (히터 재킷 포라인)', en: 'Thermal-insulated / heated process line', role: '챔버에서 TMP로 이어지는 배기 배관을 보온·가열해 식각 부산물의 응축을 막는 히터 재킷 포라인.', specs: [['기능', '배기 배관 보온·가열'], ['구성', '실리콘 폼 + 히터 재킷'], ['연결', '챔버 ↔ TMP 배기 포트']], tag: 'Cb' },
    turbopump: { ko: '진공 펌핑 스택 (TGV + TMP + 포라인)', en: 'Vacuum pumping stack — VAT TGV, Edwards TMP, foreline, roughing bypass', role: '챔버를 고진공으로 배기하고 압력을 제어하는 진공 펌핑 스택. TGV(스로틀)·TMP·러핑 바이패스·포라인으로 구성된다.', specs: [['구성', 'VAT TGV → Edwards TMP → 포라인'], ['부속', '러핑 바이패스 · N2 퍼지'], ['포라인', 'MKS 히터 재킷 + KF40']], tag: 'Cb' },
    manometers: { ko: 'CM1 · CM2 · CM3 (가열 용량성 압력계)', en: 'MKS Baratron E27H heated capacitance manometers', role: '챔버와 포라인의 압력을 측정하는 가열식 용량성 압력계 3기(CM1/CM2/CM3). 저압 공정 제어와 러핑·대기압 확인에 쓰인다.', specs: [['모델', 'MKS Baratron E27H'], ['CM1', '좌측 챔버 · 1 Torr'], ['CM2', '우측 챔버 · 10 Torr'], ['CM3', '포라인 · 1000 Torr']], tag: 'Cb' }
  };

  /* ---------- v27: per-generation GEN UI (toggle labels, chips, part sheets) ---------- */
  const GEN_V = {
    kiyo: {
      toggle: { lvbp: ['Bias Gen — LVBP', 'LVBP (Apex 1513)'], hvbp: null },
      chip: { genCover: 'GEN Cover', lvbp: 'LVBP', hvbp: null },
      genName: 'LVBP — AE Apex 1513 ×1',
      parts: {
        genCover: {
          ko: 'GEN Cover (2300 Kiyo 단층 RF 카트)', en: 'Single-deck RF generator cart · 4 casters',
          role: '2300 Kiyo의 바이어스 RF 제너레이터(Apex 1513)를 수납한 단층 이동형 RF 카트 커버.',
          specs: [['형식', '단층 흰 판금 카트 + 캐스터 ×4'], ['내부', 'AE Apex 1513 (LVBP) ×1'], ['역할', 'RF 제너레이터 보호·냉각']]
        },
        lvbp: {
          ko: 'GEN · LVBP (AE Apex 1513 · 2300 Kiyo)', en: 'Advanced Energy Apex 1513 / Lam 660-032596-014',
          role: '2300 Kiyo에서 ESC로 바이어스 RF(1.5 kW · 13.56 MHz)를 공급하는 저전력 RF 제너레이터.',
          specs: [['모델', 'Advanced Energy Apex 1513'], ['Lam P/N', '660-032596-014'], ['출력', '1.5 kW · 13.56 MHz'], ['전원', '208 V 3상']]
        }
      }
    },
    k45: {
      toggle: { lvbp: ['Bias Gen — LVBP', 'LVBP (Apex 1513)'], hvbp: null },
      chip: { genCover: 'GEN Cover', lvbp: 'LVBP', hvbp: null },
      genName: 'LVBP — AE Apex 1513 (소형 카트)',
      parts: {
        genCover: {
          ko: 'GEN Cover (Versys Kiyo45 좌·우 AC 타워 + 소형 RF 카트)', en: 'Twin AC/power towers + low RF cart',
          role: 'Kiyo45에서 좌·우 수직 AC/배전 타워와 중앙 소형 RF 카트를 감싸는 제너레이터 커버.',
          specs: [['구성', 'AC/배전 타워 ×2 + 소형 RF 카트'], ['RF 카트', '단층 커버 + 루버 그릴 + 캐스터 ×4'], ['역할', '전원·제어·RF 제너레이터 보호']]
        },
        lvbp: {
          ko: 'GEN · LVBP (AE Apex 1513 · Kiyo45)', en: 'Advanced Energy Apex 1513 / Lam 660-032596-014',
          role: 'Kiyo45에서 ESC로 바이어스 RF(1.5 kW · 13.56 MHz)를 공급하는 저전력 RF 제너레이터.',
          specs: [['모델', 'AE Apex 1513'], ['Lam P/N', '660-032596-014'], ['출력', '1.5 kW · 13.56 MHz'], ['전원', '208 V 3상']]
        }
      }
    },
    c: {
      toggle: { lvbp: ['Bias Gen — LVBP', 'LVBP (Apex 1513)'], hvbp: ['Bias Gen — HVBP', '초기형 Paramount (HVBP)'] },
      chip: { genCover: 'GEN Cover', lvbp: 'LVBP', hvbp: 'HVBP' },
      genName: 'Apex 1513 / 초기형 Paramount',
      parts: {
        genCover: {
          ko: 'GEN Cover (Kiyo C 경사 카트 + 수직 제어 랙)', en: 'Sloped-front RF cart + vertical control rack',
          role: 'Kiyo C의 경사 전면 RF 카트와 수직 제어 랙을 감싸는 제너레이터 커버.',
          specs: [['카트', '경사 전면 커버 + 캐스터 ×4'], ['제어 랙', '분리형 수직 제어 랙 (XPV559)'], ['내부', 'Apex 1513 (LVBP) / 초기형 Paramount (HVBP)']]
        },
        lvbp: {
          ko: 'GEN · LVBP (AE Apex 1513 · Kiyo C)', en: 'Advanced Energy Apex 1513 / Lam 660-032596-014',
          role: 'Kiyo C에서 ESC로 바이어스 RF(1.5 kW · 13.56 MHz)를 공급하는 저전력 RF 제너레이터.',
          specs: [['모델', 'AE Apex 1513'], ['Lam P/N', '660-032596-014'], ['출력', '1.5 kW · 13.56 MHz'], ['전원', '208 V 3상']]
        },
        hvbp: {
          ko: 'GEN · HVBP (초기형 AE Paramount)', en: 'Early Advanced Energy Paramount bias RF generator',
          role: 'Kiyo C 후기·CX에서 고전력 바이어스 RF를 공급한 초기형 AE Paramount 제너레이터.',
          specs: [['모델', 'Advanced Energy Paramount (초기형)'], ['출력', '13.56 MHz · 208 V 3상'], ['역할', '고전력 바이어스 RF 공급']]
        }
      }
    },
    e: {
      toggle: { lvbp: ['Bias Gen — LVBP', 'LVBP (Apex 1513)'], hvbp: ['Bias Gen — HVBP', 'HVBP (Lam RF Gen)'] },
      chip: {},
      genName: 'LVBP Apex 1513 / HVBP Paramount 3013',
      parts: {}
    },
    f: {
      toggle: { lvbp: ['Bias Gen — LVBP', 'LVBP (Apex 1513)'], hvbp: ['Bias Gen — HVBP', 'HVBP (Paramount 3013)'] },
      chip: { genCover: 'GEN Cover', lvbp: 'LVBP', hvbp: 'HVBP' },
      genName: 'Paramount 3013 / Apex 1513 (통합 섀시)',
      parts: {
        genCover: {
          ko: 'GEN Cover (Kiyo F 통합 하부 섀시 853-038269-624)', en: 'Integrated perforated lower chassis',
          role: 'Kiyo F의 통합 하부 섀시형 제너레이터 커버. RF 제너레이터와 Bias Match를 함께 수납·보호한다.',
          specs: [['P/N', '853-038269-624'], ['형식', '타공 판금 섀시 + 캐스터 ×6'], ['내부', 'Paramount 3013 / Apex 1513 + Bias Match']]
        },
        lvbp: {
          ko: 'GEN · LVBP (AE Apex 1513 · Kiyo F)', en: 'Advanced Energy Apex 1513 / Lam 660-032596-014',
          role: 'Kiyo F에서 ESC로 바이어스 RF(1.5 kW · 13.56 MHz)를 공급하는 저전력 RF 제너레이터.',
          specs: [['모델', 'AE Apex 1513'], ['Lam P/N', '660-032596-014'], ['출력', '1.5 kW · 13.56 MHz'], ['전원', '208 V 3상']]
        },
        hvbp: {
          ko: 'GEN · HVBP (AE Paramount 3013 · Kiyo F)', en: 'Advanced Energy Paramount 3013 / Lam 660-078399-105',
          role: 'Kiyo F에서 ESC로 고전력 바이어스 RF(3 kW · 13.56 MHz)를 공급하는 RF 제너레이터.',
          specs: [['모델', 'AE Paramount 3013'], ['Lam P/N', '660-078399-105'], ['출력', '3 kW · 13.56 MHz'], ['전원', '208 V 3상']]
        }
      }
    },
    gx: {
      toggle: { lvbp: ['Bias Gen 1', 'Bias Gen 1'], hvbp: ['Bias Gen 1+2', 'Bias Gen 1+2 (듀얼)'] },
      chip: { genCover: 'GEN Cover', lvbp: 'Bias Gen 1', hvbp: 'Bias Gen 2' },
      genName: 'Bias Gen 1 · Bias Gen 2 (듀얼 랙)',
      parts: {
        genCover: {
          ko: 'GEN Cover (Kiyo G·GX 풀폭 랙 섀시)', en: 'Full-width rack chassis · breaker panel',
          role: 'Kiyo G·GX의 듀얼 바이어스 제너레이터와 차단기 패널을 수납한 풀폭 랙 섀시 커버.',
          specs: [['형식', '풀폭 랙 섀시 + 쿨링 팬 3열'], ['차단기', 'CB11~CB15 + 측면 CB1~CB5'], ['내부', '랙 마운트 Bias Gen 1 · Bias Gen 2']]
        },
        lvbp: {
          ko: 'GEN · Bias Gen 1 (AE Paramount 3013 · 듀얼 랙)', en: 'Rack-mount bias RF generator 1 — Paramount 3013 class',
          role: 'Kiyo G·GX 듀얼 랙의 첫 번째 바이어스 RF 제너레이터(3 kW · 13.56 MHz).',
          specs: [['모델', 'AE Paramount 3013 계열 랙 모듈'], ['출력', '3 kW · 13.56 MHz'], ['전원', '208 V 3상 (4핀 AC)'], ['형식', '3U 랙 마운트']]
        },
        hvbp: {
          ko: 'GEN · Bias Gen 2 (AE Paramount 3013 · 듀얼 랙)', en: 'Rack-mount bias RF generator 2 — Paramount 3013 class',
          role: 'Kiyo G·GX 듀얼 랙의 두 번째 바이어스 RF 제너레이터로, 추가 바이어스 RF 채널을 공급한다.',
          specs: [['모델', 'AE Paramount 3013 계열 랙 모듈'], ['출력', '3 kW · 13.56 MHz'], ['전원', '208 V 3상 (4핀 AC)'], ['형식', '3U 랙 마운트']]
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
