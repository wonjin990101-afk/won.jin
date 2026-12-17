/* SJPT 실전 연습 스튜디오 — 인라인 SVG 일러스트 (외부 이미지 없이 로컬에서 그림) */
(function () {
  const S = (inner, label, ratio) =>
    `<svg class="art-svg" viewBox="0 0 400 ${ratio || 240}" role="img" aria-label="${label}" preserveAspectRatio="xMidYMid meet">${inner}</svg>`;

  /* 사람 한 명: x=중심, y=발끝 */
  function person(x, y, cloth, opt) {
    opt = opt || {};
    const skin = "var(--art-skin)";
    const hair = opt.hair || "var(--art-line)";
    const arm = opt.arm || "down";
    let arms = `<path d="M-13,-56 L-24,-30" stroke="${cloth}" stroke-width="8" stroke-linecap="round" fill="none"/>`;
    if (arm === "up") arms = `<path d="M-13,-56 L-30,-84" stroke="${cloth}" stroke-width="8" stroke-linecap="round" fill="none"/>`;
    if (arm === "phone") arms = `<path d="M13,-56 L26,-72" stroke="${cloth}" stroke-width="8" stroke-linecap="round" fill="none"/><rect x="22" y="-86" width="12" height="20" rx="3" fill="var(--art-line)"/><rect x="24" y="-83" width="8" height="13" rx="1.5" fill="var(--art-soft)"/>`;
    if (arm === "point") arms = `<path d="M13,-56 L36,-66" stroke="${cloth}" stroke-width="8" stroke-linecap="round" fill="none"/>`;
    return `<g transform="translate(${x},${y})">
      ${opt.hair === "none" ? "" : `<path d="M-13,-72 a13,13 0 0 1 26,0 q-13,-9 -26,0 z" fill="${hair}"/>`}
      <circle cx="0" cy="-72" r="12.5" fill="${skin}"/>
      <path d="M-15,-58 q15,-7 30,0 l4,34 q-19,5 -38,0 z" fill="${cloth}"/>
      ${arms}
      <path d="M-7,-24 L-7,0 M7,-24 L7,0" stroke="var(--art-line)" stroke-width="7" stroke-linecap="round"/>
      <circle cx="-4.5" cy="-73" r="1.4" fill="var(--art-line)"/><circle cx="4.5" cy="-73" r="1.4" fill="var(--art-line)"/>
      <path d="M-3,-67 q3,2.5 6,0" stroke="var(--art-line)" stroke-width="1.3" fill="none" stroke-linecap="round"/>
    </g>`;
  }

  const floor = (y) => `<rect x="0" y="${y}" width="400" height="${240 - y}" fill="var(--art-floor)"/>`;
  const bubble = (x, y, w, h, text, tail) => `
    <g><path d="M${x},${y} h${w} a10,10 0 0 1 10,10 v${h - 20} a10,10 0 0 1 -10,10 h-${w - 18} l-10,12 l-2,-12 h-${6} a10,10 0 0 1 -10,-10 v-${h - 20} a10,10 0 0 1 10,-10 z" fill="var(--art-paper)" stroke="var(--art-line)" stroke-width="2"/>
    <text x="${x + w / 2}" y="${y + h / 2 + 5}" text-anchor="middle" font-size="15" fill="var(--art-line)" font-family="Pretendard, sans-serif">${text}</text></g>`;

  const ART = {
    /* ── 제2부 ── */
    p2_q1: () => S(`
      <rect width="400" height="240" fill="var(--art-bg)"/>
      ${floor(178)}
      <rect x="34" y="40" width="86" height="66" rx="6" fill="var(--art-soft)" opacity=".55"/>
      <path d="M77,40 v66 M34,73 h86" stroke="var(--art-paper)" stroke-width="3"/>
      <rect x="118" y="128" width="180" height="12" rx="4" fill="var(--art-paper)" stroke="var(--art-line)" stroke-width="2.5"/>
      <path d="M132,140 v40 M284,140 v40" stroke="var(--art-line)" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="208" cy="128" rx="62" ry="8" fill="var(--art-soft)"/>
      ${[
        [166, 108], [196, 108], [226, 108], [256, 108]
      ].map(([cx, cy]) => `
        <circle cx="${cx}" cy="${cy}" r="13" fill="var(--art-accent)"/>
        <path d="M${cx},${cy - 13} q1,-6 4,-8" stroke="var(--art-line)" stroke-width="2" fill="none" stroke-linecap="round"/>
        <ellipse cx="${cx}" cy="${cy - 5}" rx="4" ry="6" fill="#fff" opacity=".22"/>`).join("")}
      <rect x="242" y="104" width="26" height="30" rx="6" fill="var(--art-cloth2)" opacity=".85"/>
      <path d="M250,104 v-8 h10 v8" stroke="var(--art-line)" stroke-width="2.5" fill="none"/>
    `, "탁자 위에 사과 네 개가 놓인 그림"),

    p2_q2: () => S(`
      <rect width="400" height="240" fill="var(--art-bg)"/>
      ${floor(190)}
      <circle cx="200" cy="104" r="66" fill="var(--art-paper)" stroke="var(--art-line)" stroke-width="4"/>
      <circle cx="200" cy="104" r="56" fill="none" stroke="var(--art-soft)" stroke-width="2"/>
      ${[...Array(12)].map((_, i) => `<line x1="200" y1="52" x2="200" y2="${i % 3 === 0 ? 60 : 57}" stroke="var(--art-line)" stroke-width="${i % 3 === 0 ? 3 : 1.6}" transform="rotate(${i * 30} 200 104)"/>`).join("")}
      <text x="200" y="66" text-anchor="middle" font-size="11" fill="var(--art-line)" font-family="JetBrains Mono, monospace">12</text>
      <text x="248" y="108" text-anchor="middle" font-size="11" fill="var(--art-line)" font-family="JetBrains Mono, monospace">3</text>
      <text x="200" y="154" text-anchor="middle" font-size="11" fill="var(--art-line)" font-family="JetBrains Mono, monospace">6</text>
      <text x="152" y="108" text-anchor="middle" font-size="11" fill="var(--art-line)" font-family="JetBrains Mono, monospace">9</text>
      <line x1="200" y1="104" x2="200" y2="76" stroke="var(--art-line)" stroke-width="6" stroke-linecap="round" transform="rotate(210 200 104)"/>
      <line x1="200" y1="104" x2="200" y2="62" stroke="var(--art-accent)" stroke-width="4" stroke-linecap="round" transform="rotate(180 200 104)"/>
      <circle cx="200" cy="104" r="5" fill="var(--art-line)"/>
      <rect x="300" y="150" width="70" height="40" rx="6" fill="var(--art-cloth2)" opacity=".2"/>
      <path d="M300,170 h70" stroke="var(--art-cloth2)" stroke-width="2" opacity=".6"/>
    `, "벽시계가 일곱 시 삼십 분을 가리키는 그림"),

    p2_q3: () => S(`
      <rect width="400" height="240" fill="var(--art-bg)"/>
      ${floor(196)}
      <rect x="52" y="34" width="296" height="162" rx="8" fill="var(--art-paper)" stroke="var(--art-line)" stroke-width="3"/>
      <rect x="52" y="34" width="296" height="34" rx="8" fill="var(--art-cloth)"/>
      <text x="200" y="58" text-anchor="middle" font-size="17" fill="#fff" font-family="Pretendard, sans-serif" letter-spacing="2">図 書 館</text>
      ${["月", "火", "水", "木", "金", "土", "日"].map((d, i) => {
        const x = 78 + i * 36;
        const closed = d === "水";
        return `<g>
          <rect x="${x - 14}" y="86" width="30" height="30" rx="5" fill="${closed ? "var(--art-accent)" : "var(--art-soft)"}" opacity="${closed ? 1 : .55}"/>
          <text x="${x + 1}" y="107" text-anchor="middle" font-size="15" fill="${closed ? "#fff" : "var(--art-line)"}" font-family="Pretendard, sans-serif">${d}</text>
          <text x="${x + 1}" y="132" text-anchor="middle" font-size="9" fill="var(--art-line)" font-family="Pretendard, sans-serif">${closed ? "休館" : "開館"}</text>
        </g>`;
      }).join("")}
      <text x="200" y="166" text-anchor="middle" font-size="12" fill="var(--art-line)" opacity=".8" font-family="Pretendard, sans-serif">休館日は水曜日です</text>
      <rect x="176" y="196" width="48" height="10" rx="3" fill="var(--art-line)" opacity=".5"/>
    `, "도서관 휴관 안내판, 수요일이 휴관인 그림"),

    p2_q4: () => S(`
      <rect width="400" height="240" fill="var(--art-bg)"/>
      ${floor(186)}
      <rect x="56" y="60" width="288" height="126" rx="6" fill="var(--art-paper)" stroke="var(--art-line)" stroke-width="3"/>
      <path d="M56,86 h288" stroke="var(--art-line)" stroke-width="2.5"/>
      ${[...Array(8)].map((_, i) => `<path d="M${56 + i * 36},60 l18,26 h18 z" fill="${i % 2 ? "var(--art-cloth2)" : "var(--art-paper)"}" stroke="var(--art-line)" stroke-width="1.2" opacity=".9"/>`).join("")}
      <text x="200" y="52" text-anchor="middle" font-size="14" fill="var(--art-line)" font-family="Pretendard, sans-serif">ひかりコーヒー</text>
      <rect x="92" y="102" width="216" height="52" rx="6" fill="var(--art-paper)" stroke="var(--art-line)" stroke-width="2.5"/>
      <text x="200" y="126" text-anchor="middle" font-size="12" fill="var(--art-line)" font-family="Pretendard, sans-serif" opacity=".75">お問い合わせ</text>
      <text x="200" y="146" text-anchor="middle" font-size="19" fill="var(--art-line)" letter-spacing="1" font-family="JetBrains Mono, monospace">03-1234-5678</text>
      <rect x="150" y="166" width="100" height="60" rx="4" fill="var(--art-cloth)" opacity=".85"/>
      <rect x="162" y="176" width="76" height="44" rx="3" fill="var(--art-soft)" opacity=".5"/>
      <circle cx="200" cy="200" r="4" fill="var(--art-paper)"/>
    `, "가게 간판에 전화번호 03-1234-5678이 적힌 그림"),

    /* ── 제3부 ── */
    p3_q1: () => S(`
      <rect width="400" height="240" fill="var(--art-bg)"/>
      ${floor(196)}
      <rect x="238" y="52" width="120" height="104" rx="8" fill="var(--art-paper)" stroke="var(--art-line)" stroke-width="2.5"/>
      <text x="298" y="88" text-anchor="middle" font-size="15" fill="var(--art-line)" font-family="Pretendard, sans-serif">映画</text>
      <path d="M266,112 h64 M266,124 h48" stroke="var(--art-soft)" stroke-width="4" stroke-linecap="round"/>
      <circle cx="298" cy="140" r="9" fill="var(--art-accent)" opacity=".8"/>
      ${person(126, 196, "var(--art-cloth)")}
      ${person(196, 196, "var(--art-cloth2)", { arm: "point" })}
      ${bubble(96, 62, 96, 44, "映画?")}
    `, "친구 두 명이 영화 이야기를 하는 그림"),

    p3_q2: () => S(`
      <rect width="400" height="240" fill="var(--art-bg)"/>
      ${floor(190)}
      <rect x="196" y="118" width="150" height="14" rx="4" fill="var(--art-paper)" stroke="var(--art-line)" stroke-width="2.5"/>
      <path d="M212,132 v44 M330,132 v44" stroke="var(--art-line)" stroke-width="5" stroke-linecap="round"/>
      <rect x="240" y="92" width="52" height="26" rx="3" fill="var(--art-paper)" stroke="var(--art-line)" stroke-width="2"/>
      <path d="M248,100 h36 M248,108 h24" stroke="var(--art-soft)" stroke-width="2.5"/>
      ${person(300, 190, "var(--art-cloth)")}
      ${person(128, 190, "var(--art-cloth2)")}
      <rect x="108" y="96" width="40" height="20" rx="3" fill="var(--art-accent)" opacity=".15"/>
      <text x="128" y="111" text-anchor="middle" font-size="11" fill="var(--art-accent)" font-family="Pretendard, sans-serif">上司</text>
      ${bubble(196, 40, 128, 44, "資料は?")}
    `, "상사에게 자료를 건네는 직원의 그림"),

    p3_q3: () => S(`
      <rect width="400" height="240" fill="var(--art-bg)"/>
      ${floor(200)}
      <rect x="58" y="112" width="284" height="14" rx="4" fill="var(--art-paper)" stroke="var(--art-line)" stroke-width="2.5"/>
      <rect x="58" y="126" width="284" height="52" fill="var(--art-soft)" opacity=".35"/>
      <rect x="250" y="58" width="86" height="54" rx="6" fill="var(--art-paper)" stroke="var(--art-line)" stroke-width="2"/>
      <path d="M264,88 h58 M264,100 h40" stroke="var(--art-soft)" stroke-width="3" stroke-linecap="round"/>
      ${person(120, 200, "var(--art-cloth2)")}
      ${person(300, 200, "var(--art-cloth)")}
      <rect x="96" y="132" width="34" height="14" rx="3" fill="var(--art-accent)" opacity=".2"/>
      <text x="113" y="143" text-anchor="middle" font-size="10" fill="var(--art-accent)" font-family="Pretendard, sans-serif">店員</text>
      ${bubble(150, 46, 132, 44, "何をお探し?")}
    `, "점원과 손님이 마주 선 가게 그림"),

    p3_q4: () => S(`
      <rect width="400" height="240" fill="var(--art-bg)"/>
      ${floor(200)}
      <rect x="52" y="62" width="86" height="70" rx="6" fill="var(--art-paper)" stroke="var(--art-line)" stroke-width="2.5"/>
      <circle cx="95" cy="96" r="24" fill="var(--art-soft)" opacity=".6"/>
      <path d="M95,84 v14 h9" stroke="var(--art-line)" stroke-width="3" stroke-linecap="round" fill="none"/>
      ${person(200, 200, "var(--art-cloth)", { arm: "phone" })}
      ${person(288, 200, "var(--art-cloth2)")}
      <circle cx="214" cy="112" r="3" fill="var(--art-accent)">
        <animate attributeName="opacity" values="1;.2;1" dur="1.4s" repeatCount="indefinite"/>
      </circle>
      ${bubble(236, 48, 130, 44, "遅れそう…")}
    `, "친구에게 전화로 늦는다고 말하는 그림"),

    p3_q5: () => S(`
      <rect width="400" height="240" fill="var(--art-bg)"/>
      ${floor(198)}
      <rect x="150" y="46" width="196" height="112" rx="6" fill="var(--art-paper)" stroke="var(--art-line)" stroke-width="2.5"/>
      <path d="M170,132 l34,-32 l26,20 l30,-38 l28,50 z" fill="var(--art-cloth2)" opacity=".35"/>
      <path d="M170,74 h90 M170,88 h60" stroke="var(--art-soft)" stroke-width="4" stroke-linecap="round"/>
      ${person(96, 198, "var(--art-cloth)", { arm: "point" })}
      ${person(300, 198, "var(--art-cloth2)")}
      ${bubble(24, 48, 110, 44, "発表は?")}
    `, "교수가 발표 자료를 가리키며 묻는 그림"),

    /* ── 제6부 ── */
    p6_q1: () => S(`
      <rect width="400" height="240" fill="var(--art-bg)"/>
      ${floor(180)}
      <rect x="88" y="128" width="200" height="12" rx="4" fill="var(--art-paper)" stroke="var(--art-line)" stroke-width="2.5"/>
      <path d="M104,140 v40 M272,140 v40" stroke="var(--art-line)" stroke-width="5" stroke-linecap="round"/>
      <g>
        <ellipse cx="150" cy="122" rx="34" ry="9" fill="var(--art-paper)" stroke="var(--art-line)" stroke-width="2"/>
        <path d="M132,120 q10,-14 26,-6 q10,6 6,8 z" fill="var(--art-skin)" stroke="var(--art-line)" stroke-width="1.6"/>
        <circle cx="163" cy="116" r="2" fill="var(--art-line)"/>
      </g>
      <g>
        <ellipse cx="238" cy="122" rx="34" ry="9" fill="var(--art-paper)" stroke="var(--art-line)" stroke-width="2"/>
        <rect x="220" y="108" width="36" height="12" rx="4" fill="var(--art-accent)" opacity=".8"/>
        <path d="M226,108 v-6 h24 v6" stroke="var(--art-line)" stroke-width="2"/>
      </g>
      ${person(330, 180, "var(--art-cloth)")}
      <rect x="314" y="96" width="34" height="12" rx="3" fill="var(--art-accent)" opacity=".2"/>
      <text x="331" y="106" text-anchor="middle" font-size="9" fill="var(--art-accent)" font-family="Pretendard, sans-serif">店員</text>
      ${bubble(112, 34, 168, 44, "これは違います…")}
    `, "주문과 다른 요리가 나와 점원을 부르는 그림"),

    p6_q2: () => S(`
      <rect width="400" height="240" fill="var(--art-bg)"/>
      ${floor(198)}
      <rect x="42" y="52" width="96" height="66" rx="6" fill="var(--art-paper)" stroke="var(--art-line)" stroke-width="2.5"/>
      <text x="90" y="82" text-anchor="middle" font-size="13" fill="var(--art-line)" font-family="Pretendard, sans-serif">15分</text>
      <text x="90" y="102" text-anchor="middle" font-size="10" fill="var(--art-accent)" font-family="Pretendard, sans-serif">遅れ</text>
      ${person(186, 198, "var(--art-cloth)", { arm: "phone" })}
      ${person(292, 198, "var(--art-cloth2)")}
      <rect x="300" y="120" width="58" height="26" rx="13" fill="var(--art-paper)" stroke="var(--art-line)" stroke-width="2"/>
      <path d="M310,133 h8 M326,133 h8" stroke="var(--art-line)" stroke-width="3" stroke-linecap="round"/>
      ${bubble(210, 40, 152, 44, "ごめん、遅れる!")}
    `, "약속에 늦어 친구에게 전화하는 그림"),

    p6_q3: () => S(`
      <rect width="400" height="240" fill="var(--art-bg)"/>
      ${floor(190)}
      <rect x="196" y="120" width="156" height="14" rx="4" fill="var(--art-paper)" stroke="var(--art-line)" stroke-width="2.5"/>
      <path d="M212,134 v46 M336,134 v46" stroke="var(--art-line)" stroke-width="5" stroke-linecap="round"/>
      <rect x="60" y="44" width="112" height="76" rx="6" fill="var(--art-paper)" stroke="var(--art-line)" stroke-width="2.5"/>
      <text x="116" y="68" text-anchor="middle" font-size="11" fill="var(--art-line)" font-family="Pretendard, sans-serif">来週</text>
      <text x="116" y="92" text-anchor="middle" font-size="14" fill="var(--art-accent)" font-family="Pretendard, sans-serif">金曜日</text>
      <path d="M84,104 h64" stroke="var(--art-soft)" stroke-width="3" stroke-linecap="round"/>
      ${person(300, 190, "var(--art-cloth)")}
      ${person(130, 190, "var(--art-cloth2)")}
      <rect x="110" y="98" width="42" height="18" rx="3" fill="var(--art-accent)" opacity=".15"/>
      <text x="131" y="111" text-anchor="middle" font-size="10" fill="var(--art-accent)" font-family="Pretendard, sans-serif">部長</text>
      ${bubble(186, 44, 150, 44, "休みをいただきたい…")}
    `, "부장님께 휴가를 요청하는 직원의 그림"),

    /* ── 제7부 4컷 ── */
    p7_q1: () => {
      const panel = (x, y, n, inner, label) => `
        <g transform="translate(${x},${y})">
          <rect x="0" y="0" width="190" height="132" rx="8" fill="var(--art-bg)" stroke="var(--art-line)" stroke-width="2.5"/>
          <clipPath id="cp${n}"><rect x="2" y="2" width="186" height="128" rx="7"/></clipPath>
          <g clip-path="url(#cp${n})">${inner}</g>
          <circle cx="20" cy="20" r="11" fill="var(--art-cloth)"/>
          <text x="20" y="25" text-anchor="middle" font-size="13" fill="#fff" font-family="JetBrains Mono, monospace">${n}</text>
          <text x="95" y="126" text-anchor="middle" font-size="0" fill="none">${label}</text>
        </g>`;
      const sun = `<circle cx="150" cy="40" r="18" fill="var(--art-accent)" opacity=".85"/>`;
      const rain = [...Array(12)].map((_, i) => `<line x1="${16 + (i % 6) * 30}" y1="${18 + Math.floor(i / 6) * 48}" x2="${6 + (i % 6) * 30}" y2="${34 + Math.floor(i / 6) * 48}" stroke="var(--art-cloth)" stroke-width="2.5" stroke-linecap="round" opacity=".55"/>`).join("");
      return S(`
        <rect width="400" height="290" fill="transparent"/>
        ${panel(6, 6, 1, `${sun}
          <rect x="0" y="104" width="190" height="28" fill="var(--art-floor)"/>
          <rect x="118" y="52" width="52" height="52" rx="4" fill="var(--art-paper)" stroke="var(--art-line)" stroke-width="2"/>
          <path d="M126,52 v52 M144,78 h26" stroke="var(--art-soft)" stroke-width="2"/>
          ${person(64, 118, "var(--art-cloth)")}
          <path d="M78,74 q14,-8 22,0" stroke="var(--art-soft)" stroke-width="0" fill="none"/>`, "맑은 날 우산 없이 외출")}
        ${panel(204, 6, 2, `${rain}
          <rect x="0" y="104" width="190" height="28" fill="var(--art-floor)"/>
          <path d="M0,44 q40,-26 78,-6 q36,18 66,-8 q26,-20 46,-6 v10 q-24,-12 -46,8 q-32,24 -68,4 q-38,-18 -76,8 z" fill="var(--art-soft)" opacity=".35"/>
          ${person(96, 118, "var(--art-cloth)")}
          <path d="M84,72 q10,-8 22,-2" stroke="var(--art-cloth2)" stroke-width="2.5" fill="none"/>`, "갑자기 비가 내림")}
        ${panel(6, 150, 3, `
          <rect x="0" y="0" width="190" height="132" fill="var(--art-paper)" opacity=".5"/>
          <rect x="18" y="24" width="154" height="70" rx="4" fill="var(--art-paper)" stroke="var(--art-line)" stroke-width="2"/>
          <path d="M60,24 v44 M104,24 v34" stroke="var(--art-soft)" stroke-width="3"/>
          <text x="95" y="112" text-anchor="middle" font-size="13" fill="var(--art-line)" font-family="Pretendard, sans-serif">コンビニ</text>
          ${person(150, 118, "var(--art-cloth)")}
          <rect x="34" y="72" width="26" height="18" rx="3" fill="var(--art-accent)" opacity=".18"/>
          <text x="47" y="85" text-anchor="middle" font-size="9" fill="var(--art-accent)" font-family="Pretendard, sans-serif">財布?</text>`, "편의점에서 지갑이 없음")}
        ${panel(204, 150, 4, `
          <rect x="0" y="0" width="190" height="132" fill="var(--art-paper)" opacity=".5"/>
          <rect x="0" y="104" width="190" height="28" fill="var(--art-floor)"/>
          ${person(70, 118, "var(--art-cloth)", { arm: "phone" })}
          <path d="M84,-2 q-4,50 0,105" stroke="var(--art-cloth2)" stroke-width="0" fill="none"/>
          <path d="M96,50 q34,-30 66,-2 q-6,-26 -34,-26 q-26,0 -32,28 z" fill="var(--art-cloth2)"/>
          <path d="M96,52 q34,26 66,0" stroke="var(--art-line)" stroke-width="0" fill="none"/>
          <rect x="132" y="74" width="34" height="50" rx="4" fill="var(--art-paper)" stroke="var(--art-line)" stroke-width="2"/>
          <text x="149" y="96" text-anchor="middle" font-size="8" fill="var(--art-line)" font-family="JetBrains Mono, monospace">PAY</text>
          <circle cx="149" cy="110" r="7" fill="var(--art-cloth2)" opacity=".7"/>`, "스마트폰으로 결제하고 집으로")}
      `, "4컷 만화: 우산 없이 외출, 소나기, 편의점, 모바일 결제", 290);
    }
  };

  window.SJPT_ART = (key) => (ART[key] ? ART[key]() : "");
})();
