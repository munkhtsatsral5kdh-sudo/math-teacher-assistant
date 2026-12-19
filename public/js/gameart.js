/* Тоглоомуудын нийтлэг зураг: нэрийн чимэг үсэг, нүүр зураг, тал нутаг, үеийн зам. */
(function () {
  const STAR = "M0-10L2.900-3.500 10-2.800 4.700 2 6.200 9 0 5.400-6.200 9-4.700 2-10-2.800-2.900-3.500Z";
  const starSvg = (n) => `<span class="su-stars" role="img" aria-label="${n} од">${[1, 2, 3].map((k) => `<svg viewBox="-11 -11 22 22" class="${k <= n ? "on" : ""}"><path d="${STAR}"/></svg>`).join("")}</span>`;
  const LOCK = '<svg viewBox="0 0 24 24" class="su-lock" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.600"/><rect x="4.500" y="10.500" width="15" height="11" rx="3" fill="currentColor"/></svg>';
  const BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5L8 12L15 19" fill="none" stroke="currentColor" stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const INK = "#1d1048";
  const THEME = {
    day: { sky: ["#3fb4ea", "#a6e3f2", "#fff0b5"], hill: ["#8fa8e0", "#62b59a"], land: ["#b9dc5c", "#5fae4a"], road: "#ffe9a8", edge: "#4c9440" },
    aqua: { sky: ["#15377f", "#2390b8", "#b9f5d0"], hill: ["#3f78c4", "#2fa79c"], land: ["#37c5a2", "#12788a"], road: "#e9ffd8", edge: "#0d5f74" },
    dawn: { sky: ["#7f6ae6", "#c08be8", "#ffc7a6"], hill: ["#7a3a97", "#b4447c"], land: ["#f2a04c", "#b5512f"], road: "#ffe0a0", edge: "#a0482b" },
    dusk: { sky: ["#3a1f86", "#d8487f", "#ffb45e"], hill: ["#7a3a97", "#b4447c"], land: ["#f2a04c", "#b5512f"], road: "#ffe0a0", edge: "#a0482b" },
  };
  // Зүүн, баруун тийш үргэлжилсэн уулын хормой
  function ridge(y, h, step, seed, floor) {
    let d = `M-1600 ${floor}L-1600 ${y}`;
    for (let x = -1600, k = 0; x <= 2600; x += step, k += 1) {
      const a = Math.abs(Math.sin(k * 1.7 + seed)) * h;
      d += `Q${x + step * 0.25} ${y - a * 0.55} ${x + step * 0.5} ${y - a}T${x + step} ${y - a * 0.15}`;
    }
    return `${d}L2600 ${floor}Z`;
  }
  const cloud = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-70 20Q-92 18-90 2Q-86-14-66-11Q-58-38-28-32Q-8-56 20-36Q50-40 54-14Q84-16 86 4Q86 20 66 20Z" fill="#fff"/>`;
  // Өглөөний тал: y0 нь тэнгэрийн хаяа
  function steppe(id, y0, bottom, theme = "day") {
    const c = THEME[theme];
    return `<defs><linearGradient id="${id}s" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${y0}"><stop offset="0" stop-color="${c.sky[0]}"/><stop offset=".6" stop-color="${c.sky[1]}"/><stop offset="1" stop-color="${c.sky[2]}"/></linearGradient>
        <linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="0" y1="${y0}" x2="0" y2="${bottom}"><stop offset="0" stop-color="${c.land[0]}"/><stop offset="1" stop-color="${c.land[1]}"/></linearGradient></defs>
      <rect x="-1600" y="-900" width="4200" height="${y0 + 900}" fill="url(#${id}s)"/>
      <path d="${ridge(y0, 92, 300, 0.6, y0 + 4)}" fill="${c.hill[0]}" opacity=".75"/><path d="${ridge(y0, 48, 210, 2.1, y0 + 4)}" fill="${c.hill[1]}" opacity=".8"/>
      <rect x="-1600" y="${y0}" width="4200" height="${bottom - y0 + 900}" fill="url(#${id}g)"/>`;
  }
  const bearAt = (mood, x, y, w) => window.Art.bear(mood).replace("<svg ", `<svg x="${x}" y="${y}" width="${w}" height="${(w * 260) / 220}" `);
  const face = (r) => `<circle r="${r}" fill="#fff"/><circle r="${r * 0.8}" fill="#2a6fc9"/><circle r="${r * 0.6}" fill="#fff"/><circle r="${r * 0.42}" fill="#e0502c"/><circle r="${r * 0.16}" fill="#ffcf5a"/>`;
  const bowArt = '<path d="M-5-36Q4-34 8-24Q20 0 8 24Q4 34-5 36" fill="none" stroke="#6d3314" stroke-width="7" stroke-linecap="round"/><path d="M9-20Q17 0 9 20" fill="none" stroke="#e8a24a" stroke-width="3" stroke-linecap="round"/><path d="M-5-36L-12 0L-5 36" fill="none" stroke="#fff" stroke-width="2"/>';
  const arrowArt = '<path d="M-28 0H12" stroke="#5a2f12" stroke-width="4.500" stroke-linecap="round"/><path d="M8-8L25 0L8 8L12 0Z" fill="#17324d"/><path d="M-34-7L-26 0L-34 7M-27-7L-19 0L-27 7" fill="none" stroke="#e0502c" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>';

  // Хамгаалалтын малгайтай инженер баавгай
  const helmet = `<path d="M46 58Q44 4 110 2T174 58Z" fill="#ffc21f" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M92 4Q88 30 90 56H130Q132 30 128 4Q110-2 92 4Z" fill="#ffe27a" stroke="${INK}" stroke-width="4"/><rect x="32" y="50" width="156" height="17" rx="8.500" fill="#ff9f1c" stroke="${INK}" stroke-width="5"/>`;
  const engBear = (mood, x = 0, y = 0, w = 220) => bearAt(mood, x, y, w).replace('viewBox="0 0 220 260"', 'viewBox="0 -8 220 268"').replace(/<\/svg>$/, `${helmet}</svg>`);

  /* ---------- Чимэг үсэг ---------- */
  // Үсэг бүр бага зэрэг хазайж, бараан хүрээ, зузаан ёроолтой гарна
  function letters(text, x, y, size, fill) {
    const n = [...text].length;
    const turn = Array.from({ length: n }, (_, i) => [-5, 4, -3, 5][i % 4]).join(" ");
    const lift = Array.from({ length: n }, (_, i) => [0, -0.05, 0.02, -0.035][i % 4] * size);
    const dy = lift.map((v, i) => (v - (i ? lift[i - 1] : 0)).toFixed(1)).join(" ");
    const t = (yy, extra) => `<text x="${x}" y="${yy}" dy="${dy}" rotate="${turn}" ${extra}>${text}</text>`;
    const edge = (w, c) => `fill="${c}" stroke="${c}" stroke-width="${(size * w).toFixed(1)}"`;
    return `<g class="ga-l" font-size="${size}" text-anchor="middle" stroke-linejoin="round">${t(y + size * 0.1, edge(0.3, INK))}${t(y, edge(0.3, INK))}${t(y, edge(0.1, "#fff"))}${t(y, `fill="${fill}"`)}</g>`;
  }
  const grad = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset=".15" stop-color="${a}"/><stop offset=".85" stop-color="${b}"/></linearGradient>`;
  let uid = 0;
  function logo(lines) {
    uid += 1;
    const w = Math.max(...lines.map((l) => [...l].length)) * 62 + 50;
    return `<svg class="ga-logo" viewBox="0 0 ${w} ${lines.length * 92 + 36}" aria-hidden="true"><defs>${grad(`gl${uid}`, "#ffe45c", "#ff9a1f")}</defs>${lines.map((l, i) => letters(l, w / 2, 92 + i * 92, 92, `url(#gl${uid})`)).join("")}</svg>`;
  }
  const rays = (cx, cy, c, op = 0.35) => `<g fill="${c}" opacity="${op}">${Array.from({ length: 12 }, (_, i) => {
    const p = (a) => `${(cx + Math.cos(a) * 900).toFixed(0)} ${(cy + Math.sin(a) * 900).toFixed(0)}`;
    const a = (i / 12) * Math.PI * 2;
    return `<path d="M${cx} ${cy}L${p(a)}L${p(a + 0.26)}Z"/>`;
  }).join("")}</g>`;
  const out = (inner) => `<g class="ga-out">${inner}</g>`;
  const red = (svg) => svg.replace(/#2f7be0/g, "#e23b3b").replace(/#2262bd/g, "#b32430");
  const cube = (x, y, s, r, text, c, d) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><rect x="-40" y="-32" width="80" height="80" rx="18" fill="${INK}" stroke="${INK}" stroke-width="10"/><rect x="-40" y="-32" width="80" height="80" rx="18" fill="${d}"/><rect x="-40" y="-40" width="80" height="78" rx="18" fill="${c}"/><path d="M-26 -29H10" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".55"/><text y="17" text-anchor="middle" class="ga-l" font-size="44" fill="#fff">${text}</text></g>`;
  const stand = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-14 30L-30 92M14 30L30 92" stroke="${INK}" stroke-width="17" stroke-linecap="round"/><path d="M-14 30L-30 92M14 30L30 92" stroke="#a65a24" stroke-width="8" stroke-linecap="round"/><circle r="52" fill="${INK}"/>${face(46)}</g>`;
  const shot = (x, y, deg, s) => `<g transform="translate(${x} ${y}) rotate(${deg}) scale(${s})">${out(arrowArt)}</g>`;
  const square = (defs, body) => `<svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>${defs}</defs>${body}</svg>`;

  /* ---------- Тоглоом бүрийн нүүр зураг ---------- */
  const covers = {
    sur: () => square(grad("ca", "#ffe45c", "#ff9a1f") + grad("cas", "#17a7e0", "#a5f0e2"), `<rect width="400" height="400" fill="url(#cas)"/>${rays(300, 118, "#fff")}
      <path d="M0 262Q120 206 240 246T400 226V400H0Z" fill="#4fb85a"/><path d="M0 312Q150 264 400 300V400H0Z" fill="#2f9150"/>
      ${stand(305, 112, 1.5)}${shot(300, 116, -38, 2)}
      ${out(bearAt("aim", -22, 12, 236))}<g transform="translate(200 192) rotate(-38) scale(2)">${out(bowArt)}</g>
      ${letters("Сур", 200, 308, 88, "url(#ca)")}${letters("харваа", 200, 380, 82, "url(#ca)")}`),
    ayan: () => square(grad("cb", "#fff27a", "#ffb01f") + grad("cbs", "#5a2bb8", "#ff7a59"), `<rect width="400" height="400" fill="url(#cbs)"/>${rays(210, 170, "#ffd36b", 0.28)}<circle cx="210" cy="170" r="112" fill="#ffd36b"/>
      <path d="M0 250L70 176L130 236L190 196L270 250L330 186L400 240V400H0Z" fill="#8a2f86"/><path d="M0 300Q130 236 270 280T400 262V400H0Z" fill="#c2432f"/>
      ${cube(66, 112, 1.12, -12, "+7", "#22b35e", "#12743b")}${cube(338, 92, 1.12, 11, "×2", "#9b4dff", "#6523b8")}${cube(340, 214, 0.95, -7, "√9", "#ff8a1f", "#b8520a")}
      ${out(bearAt("yay", 98, 14, 204))}
      ${letters("Мазаалайн", 200, 308, 62, "url(#cb)")}${letters("аян", 200, 382, 88, "url(#cb)")}`),
    battle: () => square(grad("cc", "#fff9d6", "#ffd21f"), `<rect width="400" height="400" fill="#2b62f0"/><path d="M0 0H250L150 400H0Z" fill="#f0413c"/>${rays(200, 170, "#fff", 0.16)}
      <path d="M268-10L172 168H214L138 410L262 196H214L300-10Z" fill="${INK}" stroke="${INK}" stroke-width="20" stroke-linejoin="round"/><path d="M268-10L172 168H214L138 410L262 196H214L300-10Z" fill="#ffe14a"/>
      ${out(red(bearAt("yay", -28, 66, 196)))}${out(bearAt("yay", 232, 66, 196))}${cube(70, 50, 0.82, -10, "+", "#ff8a1f", "#b8520a")}${cube(344, 48, 0.82, 10, "−", "#17b6a0", "#0a7567")}
      ${letters("Battle", 200, 366, 110, "url(#cc)")}`),
    daily: () => square(grad("cd", "#fff27a", "#ffb01f") + grad("cds", "#e0399a", "#7b2be0"), `<rect width="400" height="400" fill="url(#cds)"/>${rays(130, 150, "#fff", 0.18)}
      <g transform="rotate(-9 130 140)"><rect x="32" y="44" width="186" height="196" rx="26" fill="${INK}" stroke="${INK}" stroke-width="14"/><rect x="32" y="44" width="186" height="196" rx="26" fill="#fff"/><path d="M32 96V70a26 26 0 0 1 26-26H192a26 26 0 0 1 26 26V96Z" fill="#ff5a3c"/><path d="M78 26V62M172 26V62" stroke="${INK}" stroke-width="18" stroke-linecap="round"/><path d="M78 28V60M172 28V60" stroke="#ffe14a" stroke-width="9" stroke-linecap="round"/><path transform="translate(125 168) scale(5.600)" d="${STAR}" fill="#ffc21f" stroke="${INK}" stroke-width="1.800" stroke-linejoin="round"/></g>
      ${out(bearAt("think", 184, 40, 214))}
      ${letters("Өнөөдрийн", 200, 308, 62, "url(#cd)")}${letters("сорил", 200, 382, 88, "url(#cd)")}`),
  };

  const gear = (x, y, r, c) => `<g transform="translate(${x} ${y})"><g class="ga-gear">${Array.from({ length: 8 }, (_, i) => `<rect x="${-r * 0.19}" y="${-r * 1.28}" width="${r * 0.38}" height="${r * 0.5}" rx="${r * 0.08}" transform="rotate(${i * 45})" fill="${c}" stroke="${INK}" stroke-width="6"/>`).join("")}<circle r="${r}" fill="${c}" stroke="${INK}" stroke-width="7"/><circle r="${r * 0.42}" fill="#17477e" stroke="${INK}" stroke-width="6"/></g></g>`;
  const bulb = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><circle r="62" fill="#fff27a" opacity=".35"/><path d="M-17 40Q-18 28-28 18A38 38 0 1 1 28 18Q18 28 17 40Z" fill="#ffe14a" stroke="${INK}" stroke-width="6"/><path d="M-10 36V8L0 16L10 8V36" fill="none" stroke="#e8862a" stroke-width="4" stroke-linejoin="round"/><rect x="-17" y="40" width="34" height="21" rx="6" fill="#b9c6de" stroke="${INK}" stroke-width="6"/><path d="M-22-22Q-14-34 0-35" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/></g>`;
  const flask = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-17-70V-22L-54 44Q-62 66-38 66H38Q62 66 54 44L17-22V-70Z" fill="#eafcff" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/><path d="M-31 14H31L47 45Q52 58 38 58H-38Q-52 58-47 45Z" fill="#ff4fa0"/><circle cx="-12" cy="38" r="8" fill="#ffc1df"/><circle cx="14" cy="28" r="6" fill="#ffc1df"/><rect x="-25" y="-80" width="50" height="16" rx="7" fill="#ffc21f" stroke="${INK}" stroke-width="7"/></g>`;
  covers.eng = () => square(grad("ce", "#fff27a", "#ffb01f") + grad("ces", "#0c4f9e", "#27d0b4"), `<rect width="400" height="400" fill="url(#ces)"/>${rays(200, 150, "#fff", 0.16)}
      ${gear(66, 92, 46, "#ff7a45")}${gear(346, 206, 38, "#9b4dff")}${bulb(338, 78, 1)}<path d="M0 300Q130 246 270 286T400 270V400H0Z" fill="#0f6f80"/>
      ${out(engBear("yay", 92, 22, 208))}
      ${letters("Баавгай", 200, 312, 74, "url(#ce)")}${letters("инженер", 200, 384, 72, "url(#ce)")}`);
  covers.lab = () => square(grad("cf", "#fff27a", "#ffb01f") + grad("cfs", "#6a2be0", "#ff5f9e"), `<rect width="400" height="400" fill="url(#cfs)"/>${rays(130, 160, "#fff", 0.18)}
      ${flask(112, 168, 1.55)}<circle cx="96" cy="26" r="13" fill="#ffc1df" stroke="${INK}" stroke-width="5"/><circle cx="142" cy="18" r="8" fill="#ffc1df" stroke="${INK}" stroke-width="5"/>
      ${out(bearAt("hi", 178, 40, 214))}
      ${letters("Лаборатори", 200, 362, 60, "url(#cf)")}`);

  covers.games = (phys) => square(grad("cg", "#fff27a", "#ffb01f") + grad("cgs", "#7a1fd0", "#ff5f7e"), `<rect width="400" height="400" fill="url(#cgs)"/>${rays(200, 160, "#fff", 0.18)}
      ${phys ? `${gear(70, 96, 46, "#ffb01f")}${bulb(336, 84, 1)}${gear(340, 214, 36, "#27d0b4")}${out(engBear("yay", 94, 34, 212))}` : `${cube(66, 108, 1.12, -12, "+7", "#22b35e", "#12743b")}${cube(338, 92, 1.12, 11, "×2", "#2f7ff0", "#1440a8")}${cube(340, 214, 0.95, -7, "√9", "#ff8a1f", "#b8520a")}${out(bearAt("yay", 94, 34, 212))}`}
      ${letters("Тоглоом", 200, 358, 80, "url(#cg)")}`);

  /* Тоглоомын хуудасны том зураг. Баруун тал нь үргэлж харагдана. */
  const banner = () => `<svg class="ga-scene tall" viewBox="0 0 400 480" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${steppe("bt", 340, 480)}${rays(300, 220, "#fff", 0.16)}${cloud(52, 190, 0.42)}<path d="M0 410Q150 360 400 396V480H0Z" fill="#48993f"/>
    ${stand(316, 276, 1.05)}${shot(312, 280, -8, 1.7)}${out(bearAt("aim", 22, 186, 170))}<g transform="translate(181 316) rotate(-14) scale(1.400)">${out(bowArt)}</g></svg>
    <svg class="ga-scene wide" viewBox="0 0 1200 430" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">${steppe("bn", 300, 430)}${rays(1010, 130, "#fff", 0.16)}
    ${cloud(560, 70, 0.8)}${cloud(860, 52, 0.55)}<path d="M0 372Q300 320 700 366T1200 340V430H0Z" fill="#48993f"/>
    <path d="M846 268Q930 70 1120 118" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="1 15" stroke-linecap="round"/>
    ${stand(1004, 280, 0.85)}${stand(1120, 128, 0.95)}${shot(1116, 130, 14, 1.5)}
    ${out(bearAt("aim", 664, 136, 214))}<g transform="translate(864 300) rotate(-48) scale(1.750)">${out(bowArt)}</g></svg>`;

  const book = (x, y, s, a = "√9", b = "x²") => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-34Q-44-60-92-44V50Q-44 36 0 62Q44 36 92 50V-44Q44-60 0-34Z" fill="#ff5a3c" stroke="${INK}" stroke-width="20" stroke-linejoin="round"/><path d="M0-34Q-44-60-92-44V50Q-44 36 0 62Q44 36 92 50V-44Q44-60 0-34Z" fill="#fff"/><path d="M0-34V62" stroke="#c8bfe8" stroke-width="5"/><path d="M-74 4Q-46-6-18 8M-74 24Q-46 14-18 28M18 8Q46-6 74 4M18 28Q46 14 74 24" fill="none" stroke="#b9aee0" stroke-width="6" stroke-linecap="round"/><g class="ga-l" font-size="30" text-anchor="middle"><text x="-46" y="-12" fill="#1f6fe0">${a}</text><text x="46" y="-12" fill="#e0399a">${b}</text></g></g>`;
  covers.lesson = (phys) => square(grad("ch", "#fff27a", "#ffb01f") + grad("chs", "#1247c9", "#38b6ff"), `<rect width="400" height="400" fill="url(#chs)"/>${rays(200, 150, "#fff", 0.16)}
      ${out(bearAt("yay", 108, 6, 184))}${phys ? book(200, 222, 1.35, "ρ", "F") : book(200, 222, 1.35)}
      ${letters("Хичээл", 200, 372, 92, "url(#ch)")}`);
  covers.level = () => square(grad("ci", "#fff27a", "#ffb01f") + grad("cis", "#7a1fd0", "#ff6f61"), `<rect width="400" height="400" fill="url(#cis)"/>${rays(140, 160, "#fff", 0.16)}
      ${stand(128, 158, 1.75)}${shot(124, 158, 28, 2)}${out(bearAt("think", 196, 54, 200))}
      ${letters("Түвшин", 200, 372, 92, "url(#ci)")}`);

  /* ---------- Хичээлийн өргөн зураг (сайтын нүүр) ---------- */
  const wide = (defs, body) => `<svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>${defs}</defs>${body}</svg>`;
  const subjects = {
    math: () => wide(grad("sa", "#fff27a", "#ffa51f") + grad("sas", "#1238b8", "#2fb4ff"), `<rect width="600" height="400" fill="url(#sas)"/>${rays(300, 160, "#fff", 0.16)}<path d="M0 300Q180 236 360 284T600 262V400H0Z" fill="#1440a8"/>
      ${cube(96, 92, 1.35, -12, "+7", "#22b35e", "#12743b")}${cube(500, 84, 1.35, 11, "×2", "#ff7a45", "#b8431a")}${cube(70, 226, 1.05, 9, "√9", "#9b4dff", "#6523b8")}${cube(530, 222, 1.05, -9, "x²", "#ff4fa0", "#b3246b")}
      ${out(bearAt("yay", 198, 16, 204))}${letters("Математик", 300, 366, 94, "url(#sa)")}`),
    phys: () => wide(grad("sb", "#fff27a", "#ffa51f") + grad("sbs", "#075f78", "#2ee0ac"), `<rect width="600" height="400" fill="url(#sbs)"/>${rays(300, 160, "#fff", 0.16)}<path d="M0 300Q180 236 360 284T600 262V400H0Z" fill="#0a5a6b"/>
      ${flask(96, 176, 1.35)}${bulb(498, 104, 1.35)}${gear(528, 236, 38, "#9b4dff")}${out(engBear("yay", 198, 14, 204))}${letters("Физик", 300, 366, 112, "url(#sb)")}`),
    mon: () => wide(grad("sd", "#fff27a", "#ffa51f") + grad("sds", "#a81e5b", "#ff9a4a"), `<rect width="600" height="400" fill="url(#sds)"/>${rays(300, 160, "#ffe08a", 0.22)}<path d="M0 260L90 190L170 246L260 196L360 252L470 180L600 252V400H0Z" fill="#8c1f5e"/><path d="M0 300Q180 250 360 288T600 268V400H0Z" fill="#b23a2c"/>
      ${out(window.Art.gerArt(58, 158, 1.5))}${out(red(bearAt("hi", 232, 10, 190)))}${book(478, 196, 1.02, "Аа", "Өө")}${letters("Монгол хэл", 300, 366, 90, "url(#sd)")}`),
  };

  /* Сайтын нүүрний дэвсгэр: нар жаргах үеийн тал. Доод тал нь хуудасны өнгөнд уусна (home.css) */
  const homeSky = () => `<svg viewBox="0 0 1600 560" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${steppe("hs", 350, 560, "dawn")}<circle cx="800" cy="330" r="190" fill="#ffd98a" opacity=".28"/><circle cx="800" cy="330" r="128" fill="#ffe3a0" opacity=".75"/>${rays(800, 330, "#ffe08a", 0.1)}
      <path d="M-200 350Q60 300 330 344T860 346T1400 338T1900 350V700H-200Z" fill="#d9789a"/><path d="M-200 420Q200 366 640 412T1900 396V700H-200Z" fill="#9a62c8"/>
      <g opacity=".9">${cloud(250, 110, 0.9)}${cloud(1370, 84, 1)}${cloud(1130, 190, 0.5)}${cloud(470, 214, 0.45)}</g>${window.Art.gerArt(70, 262, 1.1)}${window.Art.gerArt(206, 296, 0.72)}${window.Art.gerArt(1440, 264, 1.05)}
      ${[[120, 40], [400, 34], [1240, 28], [1500, 190], [60, 176]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 2 ? 3 : 4}" fill="#fff" opacity=".8"/>`).join("")}</svg>`;

  /* «Яаж ажилладаг вэ» гурван алхмын зураг */
  const step = (c, body) => `<svg viewBox="0 0 300 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="300" height="170" fill="${c}"/>${rays(150, 90, "#fff", 0.14)}${body}</svg>`;
  const bigStar = (x, y, k, r) => `<path d="${STAR}" transform="translate(${x} ${y}) rotate(${r}) scale(${k})" fill="#ffd42e" stroke="${INK}" stroke-width="${12 / k}" stroke-linejoin="round" paint-order="stroke"/>`;
  const steps = [
    () => step("#1f6fe0", cube(66, 88, 1.05, -8, "×2", "#ff7a45", "#b8431a") + flask(152, 92, 0.82) + book(240, 88, 0.5, "Аа", "Өө")),
    () => step("#14a37f", stand(226, 78, 0.95) + shot(222, 80, -12, 1.4) + out(bearAt("aim", 30, 24, 130)) + `<g transform="translate(152 118) rotate(-14) scale(1.1)">${out(bowArt)}</g>`),
    () => step("#d63f8c", bigStar(58, 94, 3.6, -12) + bigStar(242, 94, 3.6, 12) + out(bearAt("yay", 92, 14, 118)) + bigStar(150, 142, 2.4, 0)),
  ];

  const engBanner = () => `<svg class="ga-scene tall" viewBox="0 0 400 480" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${steppe("et", 350, 480, "aqua")}${rays(200, 260, "#fff", 0.13)}${gear(66, 262, 38, "#ff7a45")}${bulb(336, 244, 0.95)}<path d="M0 410Q150 360 400 396V480H0Z" fill="#0f6f80"/>${out(engBear("yay", 112, 178, 180))}</svg>
    <svg class="ga-scene wide" viewBox="0 0 1200 430" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">${steppe("ew", 310, 430, "aqua")}${rays(890, 190, "#fff", 0.13)}${gear(726, 92, 46, "#ff7a45")}${gear(1124, 290, 46, "#9b4dff")}${bulb(1080, 106, 1.25)}<path d="M0 376Q300 326 700 370T1200 344V430H0Z" fill="#0f6f80"/>${flask(716, 322, 0.9)}${out(engBear("yay", 762, 60, 264))}</svg>`;

  /* ---------- Үеийн зам ---------- */
  /* o: { title: [мөр], about, got: { үе: од }, count, theme, play(i) } */
  function menu(box, o) {
    const { got } = o;
    const T = THEME[o.theme];
    const top = Math.max(-1, ...Object.keys(got).map(Number));
    const total = Object.values(got).reduce((a, b) => a + b, 0);
    const here = Array.from({ length: o.count }).findIndex((_, i) => !got[i]); // одоо тоглох үе
    const map = (cols, W, H, y0, first, gap, cls) => {
      const at = (i) => {
        const r = Math.floor(i / cols), c = i % cols;
        const q = r % 2 ? cols - 1 - c : c;
        return [W * ((q + 0.5) / cols) * 0.94 + W * 0.03, first + r * gap + (q % 2 ? -1 : 1) * gap * 0.11];
      };
      const pts = Array.from({ length: o.count }).map((_, i) => at(i));
      const road = pts.map(([x, y], i) => {
        if (!i) return `M${x} ${y}`;
        const [px, py] = pts[i - 1];
        if (Math.abs(px - x) > 1) return `C${(px + x) / 2} ${py} ${(px + x) / 2} ${y} ${x} ${y}`;
        const out = (x > W / 2 ? 1 : -1) * W * 0.07;
        return `C${px + out} ${py + gap * 0.2} ${x + out} ${y - gap * 0.2} ${x} ${y}`;
      }).join("");
      return `<div class="su-map ${cls}" style="aspect-ratio:${W}/${H}"><svg class="su-land" viewBox="0 0 ${W} ${H}" aria-hidden="true">${steppe(cls, y0, H, o.theme)}${cols > 3 ? cloud(W * 0.56, y0 * 0.42, 0.75) : ""}${cloud(W * 0.9, y0 * 0.62, 0.5)}${window.Art.gerArt(W * 0.7, y0 - 44, 0.7)}
          <path d="${road}" fill="none" stroke="${T.edge}" stroke-width="30" stroke-linecap="round" opacity=".5"/><path d="${road}" fill="none" stroke="${T.road}" stroke-width="20" stroke-linecap="round"/></svg>
        ${Array.from({ length: o.count }).map((_, i) => {
          const open = i <= top + 2;
          const [x, y] = pts[i];
          return `<button type="button" data-lv="${i}" ${open ? "" : "disabled"} class="su-node${got[i] ? " done" : ""}${i === here ? " here" : ""}" style="left:${(x / W) * 100}%;top:${(y / H) * 100}%" aria-label="${i + 1}-р үе${open ? "" : ", түгжээтэй"}"><b>${open ? i + 1 : LOCK}</b>${got[i] ? starSvg(got[i]) : ""}${i === here ? `<i class="${x > W / 2 ? "l" : "r"}">${window.Art.bear("hi")}</i>` : ""}</button>`;
        }).join("")}</div>`;
    };
    box.innerHTML = `<section class="su-menu ${o.theme}"><header><div><h1 aria-label="${o.title.join(" ")}">${logo(o.title)}</h1><p>${o.about.replace(/ ([=+]) /g, "\u00a0$1\u00a0")}</p></div><span class="su-total"><svg viewBox="-11 -11 22 22" aria-hidden="true"><path d="${STAR}"/></svg>${total} / ${o.count * 3}</span></header>
      ${map(6, 1200, 640, 236, 350, 180, "wide")}${map(3, 400, 760, 190, 270, 130, "tall")}</section>`;
    box.querySelectorAll("[data-lv]").forEach((b) => b.addEventListener("click", () => o.play(Number(b.dataset.lv))));
  }

  window.GameArt = { subjects, homeSky, steps, STAR, INK, engBear, engBanner, starSvg, BACK, steppe, cloud, bearAt, face, bowArt, arrowArt, logo, covers, banner, menu };
})();
