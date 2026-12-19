/* Сайтын зургууд (SVG): тарвага баатар, талын зураг, товчны зургууд. Гаднаас зураг татахгүй тул интернэтгүй ч гарна. */
(function () {
  /* mood: "hi" даллана, "yay" баярлана, "think" бодно */
  function marmot(mood = "hi") {
    const yay = mood === "yay";
    const think = mood === "think";
    const eyes = yay
      ? '<path d="M84 80q7-9 14 0M122 80q7-9 14 0" fill="none" stroke="#2b1a12" stroke-width="5" stroke-linecap="round"/>'
      : `<g class="mm-eyes"><ellipse cx="91" cy="79" rx="7.5" ry="9" fill="#2b1a12"/><ellipse cx="129" cy="79" rx="7.5" ry="9" fill="#2b1a12"/><circle cx="${think ? 94 : 93.5}" cy="${think ? 74 : 76}" r="2.8" fill="#fff"/><circle cx="${think ? 132 : 131.5}" cy="${think ? 74 : 76}" r="2.8" fill="#fff"/></g>`;
    const armL = yay
      ? '<path d="M62 152Q34 128 34 98" class="mm-arm"/><circle cx="34" cy="95" r="11" fill="#8a5a36"/>'
      : '<path d="M62 154Q50 178 72 190" class="mm-arm"/>';
    const armR = think
      ? '<path d="M158 156Q172 132 140 116" class="mm-arm"/><circle cx="138" cy="114" r="10" fill="#8a5a36"/>'
      : `<g class="mm-wave"><path d="M158 152Q188 130 186 98" class="mm-arm"/><circle cx="186" cy="94" r="11" fill="#8a5a36"/></g>`;
    return `<svg class="mm mm-${mood}" viewBox="0 0 220 260" aria-hidden="true">
      <ellipse cx="110" cy="248" rx="72" ry="9" fill="rgba(8,30,30,.28)"/>
      <path d="M160 226Q206 232 202 196Q198 184 188 194Q184 212 156 208Z" fill="#6f4527"/>
      <path d="M110 108C64 108 48 160 50 204C52 240 78 246 110 246S168 240 170 204C172 160 156 108 110 108Z" fill="#a8703f"/>
      <path d="M110 134C82 134 74 170 75 202C76 232 92 240 110 240S144 232 145 202C146 170 138 134 110 134Z" fill="#f4d9ac"/>
      <ellipse cx="82" cy="243" rx="22" ry="9" fill="#6f4527"/><ellipse cx="138" cy="243" rx="22" ry="9" fill="#6f4527"/>
      <circle cx="64" cy="46" r="14" fill="#8a5a36"/><circle cx="156" cy="46" r="14" fill="#8a5a36"/><circle cx="64" cy="47" r="7" fill="#e7a98a"/><circle cx="156" cy="47" r="7" fill="#e7a98a"/>
      <path d="M110 24C68 24 50 52 50 82C50 116 78 128 110 128S170 116 170 82C170 52 152 24 110 24Z" fill="#b87d48"/>
      <path d="M110 24C92 24 80 30 72 37Q92 52 110 50Q128 52 148 37C140 30 128 24 110 24Z" fill="#7c4e2d"/>
      <ellipse cx="72" cy="99" rx="17" ry="14" fill="#f0c48f"/><ellipse cx="148" cy="99" rx="17" ry="14" fill="#f0c48f"/>
      <ellipse cx="68" cy="97" rx="7" ry="4.5" fill="#ee8c70" opacity=".75"/><ellipse cx="152" cy="97" rx="7" ry="4.5" fill="#ee8c70" opacity=".75"/>
      <ellipse cx="110" cy="101" rx="26" ry="19" fill="#fbe9cb"/>
      <rect x="102" y="106" width="8" height="13" rx="2" fill="#fff" stroke="#d8bd92"/><rect x="110" y="106" width="8" height="13" rx="2" fill="#fff" stroke="#d8bd92"/>
      <path d="M96 103Q103 112 110 104Q117 112 124 103" fill="none" stroke="#5b371f" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M100 90Q110 84 120 90Q118 99 110 100Q102 99 100 90Z" fill="#3a2217"/>
      ${eyes}
      <path d="M66 130Q110 152 154 130L157 143Q110 168 63 143Z" fill="#e6492d"/><path d="M128 146L150 184L136 188L122 151Z" fill="#c93a20"/>
      ${armL}${armR}
    </svg>`;
  }

  function scene() {
    const tuft = (x, y, s = 1) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 0Q-2-12-9-18M0 0Q0-14 1-24M0 0Q3-12 11-17" fill="none" stroke="var(--s-tuft)" stroke-width="3" stroke-linecap="round"/>`;
    const flower = (x, y, c) => `<g transform="translate(${x} ${y})"><path d="M0 0V16" stroke="var(--s-tuft)" stroke-width="2.5"/><circle cx="-4" r="4" fill="${c}"/><circle cx="4" r="4" fill="${c}"/><circle cy="-4" r="4" fill="${c}"/><circle cy="4" r="4" fill="${c}"/><circle r="3" fill="#fff3c4"/></g>`;
    const horse = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" fill="var(--s-horse)" d="M0 18Q2 8 14 9L34 10Q42 8 46 0L49-5L52-1Q59 3 62 9L58 13L52 10Q50 20 46 24L47 44H43L41 28Q30 30 18 27L12 34L13 44H9L7 33L9 25Q5 22 5 17Q-1 22-2 33Q-6 24 0 18Z"/>`;
    const ger = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="smoke" d="M62 -6q-10-12 2-22t0-24" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".45"/><path d="M8 34Q60 26 112 34V74Q60 84 8 74Z" fill="#fff6e6"/><path d="M0 36Q36 8 52 4H68Q84 8 120 36Q60 25 0 36Z" fill="#f2dfc0"/><path d="M52 4Q60-2 68 4L70 9Q60 5 50 9Z" fill="#c63d25"/><path d="M0 36Q60 25 120 36V43Q60 32 0 43Z" fill="#c63d25"/><rect x="49" y="42" width="22" height="37" rx="2" fill="#1c6a74"/><path d="M60 43V78" stroke="#8fd0cf" stroke-width="1.5"/></g>`;
    return `<svg class="scene" viewBox="0 0 1200 440" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--s1)"/><stop offset=".45" stop-color="var(--s2)"/><stop offset=".78" stop-color="var(--s3)"/></linearGradient></defs>
      <rect width="1200" height="440" fill="url(#sky)"/>
      <circle cx="690" cy="232" r="92" fill="var(--sun)" opacity=".25"/><circle cx="690" cy="232" r="58" fill="var(--sun)"/>
      <g class="cloud" fill="#fff" opacity=".5"><path transform="translate(430 -6) scale(.9)" d="M120 120h150a20 20 0 0 0-8-38a34 34 0 0 0-62-12a26 26 0 0 0-44 12a20 20 0 0 0-36 38Z"/></g>
      <g class="cloud slow" fill="#fff" opacity=".38"><path transform="translate(720 -14) scale(.85)" d="M120 120h150a20 20 0 0 0-8-38a34 34 0 0 0-62-12a26 26 0 0 0-44 12a20 20 0 0 0-36 38Z"/></g>
      <path d="M0 270L110 196L190 244L300 170L430 262L520 222L640 280L770 206L860 252L985 168L1090 240L1200 190V440H0Z" fill="var(--m1)"/>
      <path d="M0 316Q150 250 330 296T640 288T930 290T1200 268V440H0Z" fill="var(--m2)"/>
      ${horse(752, 262, .8)}${horse(822, 270, .62)}${horse(452, 276, .55)}
      <path d="M0 360Q210 290 470 340T880 330T1200 318V440H0Z" fill="var(--m3)"/>
      ${ger(560, 264, .95)}
      <path d="M0 402Q260 340 560 388T1200 366V440H0Z" fill="var(--m4)"/>
      ${tuft(90, 402)}${tuft(330, 396, .9)}${tuft(505, 412, 1.1)}${tuft(700, 416)}${tuft(1120, 404, 1.2)}
      ${flower(150, 404, "#ff8a6b")}${flower(455, 398, "#ffd15c")}${flower(640, 408, "#ff8a6b")}${flower(760, 404, "#b9dcff")}
    </svg>`;
  }

  const icon = {
    book: '<svg viewBox="0 0 120 96" aria-hidden="true"><path d="M60 22Q36 8 10 16V78Q36 70 60 84Q84 70 110 78V16Q84 8 60 22Z" fill="#fff"/><path d="M60 22V84" stroke="#c9d6e6" stroke-width="3"/><path d="M22 32Q36 28 48 34M22 46Q36 42 48 48M22 60Q36 56 48 62" fill="none" stroke="#9db4d0" stroke-width="4" stroke-linecap="round"/><path d="M74 60L86 34L99 60Z" fill="none" stroke="#e6492d" stroke-width="5" stroke-linejoin="round"/><path d="M88 6V30L94 25L100 30V6Z" fill="#ffd15c"/></svg>',
    battle: '<svg viewBox="0 0 120 96" aria-hidden="true"><g stroke-linecap="round"><path d="M28 78L88 16" stroke="#fff" stroke-width="10"/><path d="M92 78L32 16" stroke="#ffe3a3" stroke-width="10"/><path d="M24 62L44 82M96 62L76 82" stroke="#3b1a12" stroke-width="8"/><path d="M28 78L18 88M92 78L102 88" stroke="#3b1a12" stroke-width="8"/></g><path d="M60 2L65 13L77 14L68 22L71 34L60 27L49 34L52 22L43 14L55 13Z" fill="#ffd15c"/></svg>',
    target: '<svg viewBox="0 0 120 96" aria-hidden="true"><circle cx="56" cy="52" r="42" fill="#fff"/><circle cx="56" cy="52" r="30" fill="#e6492d"/><circle cx="56" cy="52" r="18" fill="#fff"/><circle cx="56" cy="52" r="8" fill="#e6492d"/><path d="M56 52L98 14" stroke="#2c2340" stroke-width="5" stroke-linecap="round"/><path d="M92 8L94 19L106 20L114 8L103 8L101 0Z" fill="#ffd15c"/></svg>',
    flask: '<svg viewBox="0 0 120 96" aria-hidden="true"><path d="M46 8H74V36L98 80Q102 92 88 92H32Q18 92 22 80L46 36Z" fill="#fff" opacity=".95"/><path d="M37 54H83L96 79Q99 88 88 88H32Q21 88 24 79Z" fill="#ffd15c"/><circle class="bub" cx="50" cy="72" r="6" fill="#fff"/><circle class="bub b2" cx="70" cy="66" r="4" fill="#fff"/><circle class="bub b3" cx="64" cy="80" r="5" fill="#fff"/><rect x="40" y="3" width="40" height="9" rx="4.5" fill="#2c4a52"/></svg>',
  };

  window.Art = { marmot, scene, icon };
})();
