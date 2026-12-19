/* Сайтын зургууд (SVG): мазаалай баатар, говийн зураг, товчны зургууд. Гаднаас зураг татахгүй тул интернэтгүй ч гарна. */
(function () {
  /* Мазаалай (говийн баавгай): энгийн, цөөн өнгөтэй. mood: "hi" даллана, "yay" баярлана, "think" бодно */
  function bear(mood = "hi") {
    const yay = mood === "yay";
    const think = mood === "think";
    const aim = mood === "aim"; // нум барьсан
    const F = "#c98f56", D = "#b07a44", L = "#f6dfba", K = "#3b241a";
    const line = (d, w, c = K) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const eyes = yay
      ? line("M62 98Q71 87 80 98M140 98Q149 87 158 98", 5.5)
      : `<g class="mm-eyes"><circle cx="72" cy="96" r="8" fill="${K}"/><circle cx="148" cy="96" r="8" fill="${K}"/><circle cx="${think ? 74 : 75}" cy="${think ? 92 : 93}" r="2.8" fill="#fff"/><circle cx="${think ? 150 : 151}" cy="${think ? 92 : 93}" r="2.8" fill="#fff"/></g>`;
    const mouth = yay
      ? `<path d="M99 117Q110 121 121 117Q120 131 110 131T99 117Z" fill="#8f3527"/><path d="M104 127Q110 122 116 127Q114 131 110 131T104 127Z" fill="#f5917c"/>`
      : think ? line("M105 121Q110 118 116 120", 3.6) : line("M101 116Q105.500 123 110 116Q114.500 123 119 116", 3.6);
    const armL = yay ? line("M72 172Q46 160 36 138", 25, D) : aim ? line("M66 178Q92 206 140 176", 24, D) : line("M70 176Q52 190 56 206", 25, D);
    const armR = think ? line("M150 176Q170 166 150 146", 23, D) : aim ? line("M150 176Q180 182 206 168", 24, D) : `<g class="mm-wave">${line("M148 172Q174 160 184 138", 25, D)}</g>`;
    return `<svg class="mm mm-${mood}" viewBox="0 0 220 260" aria-hidden="true">
      <ellipse cx="110" cy="250" rx="60" ry="7" fill="rgba(40,20,10,.26)"/>
      <ellipse cx="82" cy="240" rx="22" ry="12" fill="${D}"/><ellipse cx="138" cy="240" rx="22" ry="12" fill="${D}"/>
      <path d="M110 138C72 138 56 174 56 206C56 234 80 244 110 244S164 234 164 206C164 174 148 138 110 138Z" fill="${F}"/>
      <ellipse cx="110" cy="208" rx="33" ry="31" fill="${L}"/>
      <circle cx="48" cy="40" r="23" fill="${F}"/><circle cx="172" cy="40" r="23" fill="${F}"/><circle cx="50" cy="42" r="12" fill="#eeb08c"/><circle cx="170" cy="42" r="12" fill="#eeb08c"/>
      <path d="M110 20C58 20 28 50 28 90C28 128 62 148 110 148S192 128 192 90C192 50 162 20 110 20Z" fill="${F}"/>
      <ellipse cx="50" cy="114" rx="12" ry="8" fill="#f08a6c" opacity=".6"/><ellipse cx="170" cy="114" rx="12" ry="8" fill="#f08a6c" opacity=".6"/>
      <ellipse cx="110" cy="113" rx="28" ry="21" fill="${L}"/>
      ${mouth}
      <ellipse cx="110" cy="105" rx="9.500" ry="7" fill="${K}"/><ellipse cx="107" cy="103" rx="2.800" ry="1.600" fill="#fff" opacity=".7"/>
      ${eyes}${think ? line("M64 78Q72 74 80 77M140 73Q149 69 157 75", 4, D) : ""}
      ${armL}${armR}
      <path d="M64 139Q110 166 156 139Q165 150 154 158Q110 180 66 158Q55 150 64 139Z" fill="#2f7be0"/><path d="M122 162Q136 180 133 200Q124 205 114 201Q116 182 106 168Z" fill="#2262bd"/>
    </svg>`;
  }

  // Монгол гэр: намхан дугуй хана, налуу дээвэр, тооно, өрх, яндан, бүслүүр, улбар шар модон хаалга
  const gerArt = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" stroke-linecap="round" stroke-linejoin="round">
    <path class="smoke" d="M72 -22q-9-9 2-17t0-18" fill="none" stroke="#fff" stroke-width="6" opacity=".45"/>
    <path d="M2 36Q60 46 118 36V74Q60 86 2 74Z" fill="#fbf6ea"/><path d="M84 41Q104 39 118 36V74Q104 78 84 80Z" fill="#e3d8c4"/>
    <path d="M2 49Q60 59 118 49M2 63Q60 74 118 63" fill="none" stroke="#a9875c" stroke-width="2"/>
    <rect x="69" y="-20" width="6" height="28" fill="#6b7078"/><path d="M67 -20H77" stroke="#50555c" stroke-width="3"/>
    <path d="M0 37L44 9Q60 5 76 9L120 37Q60 48 0 37Z" fill="#fffaf0"/><path d="M76 9L120 37Q106 40.500 88 42L68 8Z" fill="#eadfcb"/>
    <path d="M46 10L22 40M74 10L98 40M52 9L42 43M68 9L78 43" fill="none" stroke="#b99a70" stroke-width="1.5"/>
    <path d="M0 37Q60 48 120 37" fill="none" stroke="#2c62ac" stroke-width="3.4"/>
    <path d="M44 9Q46 2 60 1T76 9Q60 13 44 9Z" fill="#d9632b"/><path d="M60 1V11M52 2.500L50 10.500M68 2.500L70 10.500" stroke="#7d3015" stroke-width="1.8"/><path d="M44 9Q46 2 59 1L57 11Q50 11 44 9Z" fill="#fffaf0" stroke="#cdbb9b" stroke-width="1"/>
    <rect x="46" y="43" width="28" height="39" rx="1.500" fill="#8f3a17"/><rect x="49" y="46" width="22" height="34" fill="#e0702c"/><path d="M60 46V80" stroke="#8f3a17" stroke-width="1.8"/>
    <path d="M54.500 52l3.200 4-3.200 4-3.200-4ZM65.500 52l3.200 4-3.200 4-3.200-4ZM54.500 66l3.200 4-3.200 4-3.200-4ZM65.500 66l3.200 4-3.200 4-3.200-4Z" fill="#ffd15c"/></g>`;
  function ger() { return `<svg viewBox="-4 -24 128 110" aria-hidden="true">${gerArt(0, 0, 1)}</svg>`; }

  function scene() {
    const tuft = (x, y, s = 1) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 0Q-2-12-9-18M0 0Q0-14 1-24M0 0Q3-12 11-17" fill="none" stroke="var(--s-tuft)" stroke-width="3" stroke-linecap="round"/>`;
    // Хоёр бөхт тэмээ
    const camel = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" fill="var(--s-horse)" d="M4 26Q4 18 12 17Q16 2 22 4Q28 6 30 16Q34 18 37 16Q40 1 46 3Q52 5 53 17Q60 22 64 15L66 3Q66-5 72-7L75-11L77-7Q85-6 87-1L85 3L76 4L74 18Q72 31 59 33L59 58H54L52 36H48L49 58H44L42 36Q32 39 22 35L20 46L22 58H17L14 46L12 58H7L9 42Q4 36 4 30L1 38L0 37Z"/>`;
    // Заг
    const saxaul = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0Q-4-16-2-26Q-10-34-20-38M-2-24Q6-38 4-52M0-18Q14-26 24-40M-12-34Q-16-44-14-52M14-28Q24-28 32-34" fill="none" stroke="#5b3a26" stroke-width="5" stroke-linecap="round"/><g fill="var(--s-tuft)"><ellipse cx="-22" cy="-44" rx="15" ry="10"/><ellipse cx="4" cy="-58" rx="18" ry="12"/><ellipse cx="28" cy="-46" rx="16" ry="10"/><ellipse cx="-10" cy="-54" rx="12" ry="9"/></g></g>`;
    return `<svg class="scene" viewBox="0 0 1200 440" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--s1)"/><stop offset=".45" stop-color="var(--s2)"/><stop offset=".78" stop-color="var(--s3)"/></linearGradient></defs>
      <rect width="1200" height="440" fill="url(#sky)"/>
      <circle cx="690" cy="232" r="92" fill="var(--sun)" opacity=".25"/><circle cx="690" cy="232" r="58" fill="var(--sun)"/>
      <g class="cloud" fill="#fff" opacity=".5"><path transform="translate(430 46) scale(.8)" d="M120 120h150a20 20 0 0 0-8-38a34 34 0 0 0-62-12a26 26 0 0 0-44 12a20 20 0 0 0-36 38Z"/></g>
      <g class="cloud slow" fill="#fff" opacity=".38"><path transform="translate(690 40) scale(.6)" d="M120 120h150a20 20 0 0 0-8-38a34 34 0 0 0-62-12a26 26 0 0 0-44 12a20 20 0 0 0-36 38Z"/></g>
      <path d="M0 270L110 196L190 244L300 170L430 262L520 222L640 280L770 206L860 252L985 168L1090 240L1200 190V440H0Z" fill="var(--m1)"/>
      <path d="M0 316Q150 250 330 296T640 288T930 290T1200 268V440H0Z" fill="var(--m2)"/>
      ${camel(752, 250, .85)}${camel(838, 262, .62)}${camel(430, 268, .55)}
      <path d="M0 360Q210 290 470 340T880 330T1200 318V440H0Z" fill="var(--m3)"/>
      ${gerArt(548, 258, 1.12)}
      <path d="M0 402Q260 340 560 388T1200 366V440H0Z" fill="var(--m4)"/>
      ${tuft(90, 402)}${tuft(505, 412, 1.1)}${tuft(790, 410)}${tuft(1120, 404, 1.2)}
      ${saxaul(300, 400, 1.05)}${saxaul(700, 404, .8)}
    </svg>`;
  }

  const icon = {
    gear: '<svg viewBox="0 0 120 96" aria-hidden="true"><rect x="53" y="6" width="14" height="20" rx="3" transform="rotate(0 60 48)" fill="#ffd15c"/><rect x="53" y="6" width="14" height="20" rx="3" transform="rotate(45 60 48)" fill="#ffd15c"/><rect x="53" y="6" width="14" height="20" rx="3" transform="rotate(90 60 48)" fill="#ffd15c"/><rect x="53" y="6" width="14" height="20" rx="3" transform="rotate(135 60 48)" fill="#ffd15c"/><rect x="53" y="6" width="14" height="20" rx="3" transform="rotate(180 60 48)" fill="#ffd15c"/><rect x="53" y="6" width="14" height="20" rx="3" transform="rotate(225 60 48)" fill="#ffd15c"/><rect x="53" y="6" width="14" height="20" rx="3" transform="rotate(270 60 48)" fill="#ffd15c"/><rect x="53" y="6" width="14" height="20" rx="3" transform="rotate(315 60 48)" fill="#ffd15c"/><circle cx="60" cy="48" r="31" fill="#ffd15c"/><circle cx="60" cy="48" r="14" fill="#7a2f5c"/></svg>',
    bow: '<svg viewBox="0 0 120 96" aria-hidden="true"><circle cx="90" cy="46" r="26" fill="#fff"/><circle cx="90" cy="46" r="18" fill="#e6492d"/><circle cx="90" cy="46" r="10" fill="#fff"/><circle cx="90" cy="46" r="4" fill="#e6492d"/><path d="M22 6Q62 46 22 88" fill="none" stroke="#7a3d12" stroke-width="8" stroke-linecap="round"/><path d="M22 6L12 47L22 88" fill="none" stroke="#fff" stroke-width="3"/><path d="M8 47H78" stroke="#ffd15c" stroke-width="6" stroke-linecap="round"/><path d="M74 37L90 47L74 57Z" fill="#17233c"/></svg>',
    read: '<svg viewBox="0 0 120 96" aria-hidden="true"><rect x="18" y="4" width="80" height="88" rx="10" fill="#fff"/><path d="M36 26H78M36 40H78M36 68H64" stroke="#9db4d0" stroke-width="5" stroke-linecap="round"/><path d="M32 54H82" stroke="#ffd15c" stroke-width="13" stroke-linecap="round"/><path d="M36 54H78" stroke="#8a5a12" stroke-width="5" stroke-linecap="round"/></svg>',
    book: '<svg viewBox="0 0 120 96" aria-hidden="true"><path d="M60 22Q36 8 10 16V78Q36 70 60 84Q84 70 110 78V16Q84 8 60 22Z" fill="#fff"/><path d="M60 22V84" stroke="#c9d6e6" stroke-width="3"/><path d="M22 32Q36 28 48 34M22 46Q36 42 48 48M22 60Q36 56 48 62" fill="none" stroke="#9db4d0" stroke-width="4" stroke-linecap="round"/><path d="M74 60L86 34L99 60Z" fill="none" stroke="#e6492d" stroke-width="5" stroke-linejoin="round"/><path d="M88 6V30L94 25L100 30V6Z" fill="#ffd15c"/></svg>',
    battle: '<svg viewBox="0 0 120 96" aria-hidden="true"><g stroke-linecap="round"><path d="M28 78L88 16" stroke="#fff" stroke-width="10"/><path d="M92 78L32 16" stroke="#ffe3a3" stroke-width="10"/><path d="M24 62L44 82M96 62L76 82" stroke="#3b1a12" stroke-width="8"/><path d="M28 78L18 88M92 78L102 88" stroke="#3b1a12" stroke-width="8"/></g><path d="M60 2L65 13L77 14L68 22L71 34L60 27L49 34L52 22L43 14L55 13Z" fill="#ffd15c"/></svg>',
    target: '<svg viewBox="0 0 120 96" aria-hidden="true"><circle cx="56" cy="52" r="42" fill="#fff"/><circle cx="56" cy="52" r="30" fill="#e6492d"/><circle cx="56" cy="52" r="18" fill="#fff"/><circle cx="56" cy="52" r="8" fill="#e6492d"/><path d="M56 52L98 14" stroke="#2c2340" stroke-width="5" stroke-linecap="round"/><path d="M92 8L94 19L106 20L114 8L103 8L101 0Z" fill="#ffd15c"/></svg>',
    game: '<svg viewBox="0 0 120 96" aria-hidden="true"><path d="M4 92V66H40V48H76V66H116V92Z" fill="#fff"/><path d="M4 66H40V74H4ZM40 48H76V56H40ZM76 66H116V74H76Z" fill="#ffd15c"/><circle cx="22" cy="46" r="14" fill="#1c62c4"/><path d="M22 39V53M15 46H29" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="58" cy="26" r="14" fill="#cf4426"/><path d="M53 21L63 31M63 21L53 31" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M98 64V26L116 35L98 44" fill="#ffd15c" stroke="#33230a" stroke-width="3" stroke-linejoin="round"/></svg>',
    flask: '<svg viewBox="0 0 120 96" aria-hidden="true"><path d="M46 8H74V36L98 80Q102 92 88 92H32Q18 92 22 80L46 36Z" fill="#fff" opacity=".95"/><path d="M37 54H83L96 79Q99 88 88 88H32Q21 88 24 79Z" fill="#ffd15c"/><circle class="bub" cx="50" cy="72" r="6" fill="#fff"/><circle class="bub b2" cx="70" cy="66" r="4" fill="#fff"/><circle class="bub b3" cx="64" cy="80" r="5" fill="#fff"/><rect x="40" y="3" width="40" height="9" rx="4.5" fill="#2c4a52"/></svg>',
  };

  window.Art = { bear, ger, gerArt, scene, icon };
})();
