/* «Сур харваа»: координатын хавтгайд тэгшитгэлээр сум харвадаг тоглоом. Дүрэм нь surcore.js, үе нь surlevels.js. */
(function () {
  const K = window.SurCore;
  const KEY = "mta_sur"; // { сурагчийн id: { анги: { үе: од } } }
  const ABOUT = {
    6: "цэгийн координат, тэгш хэм, y = mx хамаарал",
    7: "y = mx + c шулуун",
    8: "налалт, Ax + By = C, y = ax²",
    9: "квадрат функц, тэгшитгэлийн систем",
  };
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch { return {}; } };
  const stars = (id, grade) => (read()[id] || {})[grade] || {};
  function save(id, grade, i, n) {
    const all = read();
    const mine = ((all[id] ||= {})[grade] ||= {});
    const first = !mine[i];
    mine[i] = Math.max(mine[i] || 0, n);
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* ignore */ }
    return first;
  }

  /* ---------- Тоо, тэгшитгэл бичих ---------- */
  const tie = (t) => t.replace(/([a-zA-Z])-/g, "$1\u2011"); // «m-ийг» мөр дамжихгүй
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  // value → [тэмдэг, HTML]. Хуваарь нь 1, 2, 3, 4-ийн аль нэг.
  function parts(value) {
    const a = Math.abs(value);
    for (const d of [1, 2, 3, 4]) {
      const n = Math.round(a * d);
      if (Math.abs(a * d - n) > 1e-6) continue;
      const g = gcd(n, d) || 1;
      return [value < 0, d / g === 1 ? String(n / g) : `<span class="su-fr"><i>${n / g}</i><i>${d / g}</i></span>`];
    }
    return [value < 0, String(Math.round(a * 100) / 100).replace(".", ",")];
  }
  const num = (v) => { const [neg, h] = parts(v); return `${neg ? "−" : ""}${h}`; };
  const x2 = "<em>x</em>²", x1 = "<em>x</em>", y1 = "<em>y</em>";
  function sum(terms) { // [коэффициент, үсэг, тохируулдаг эсэх]
    return terms.filter(([c], i) => c !== undefined && (terms.length > 1 ? true : i === 0)).map(([c, s, mine], i) => {
      const [neg, h] = parts(c);
      const body = `${s && Math.abs(c) === 1 ? "" : h}${s}`;
      return `${i ? (neg ? " − " : " + ") : neg ? "−" : ""}${mine ? `<b>${body}</b>` : body}`;
    }).join("");
  }
  function equation(level, v) {
    const my = (k) => k in level.p;
    if (level.mode === "pt") return `(<b>${num(v.x)}</b>; <b>${num(v.y)}</b>)`;
    if (v.B !== undefined) return `${sum([[v.A, x1, my("A")], [v.B, y1, false]])} = ${my("C") ? `<b>${num(v.C)}</b>` : num(v.C)}`;
    const list = v.q ? [[v.a, x2, my("a")], [v.b, x1, my("b")], [v.c, "", my("c")]] : [[v.m, x1, my("m")], [v.c, "", my("c")]];
    return `${y1} = ${sum(list.filter((t) => t[0] !== undefined))}`;
  }

  /* ---------- Зураг ---------- */
  const STAR = "M0-10L2.900-3.500 10-2.800 4.700 2 6.200 9 0 5.400-6.200 9-4.700 2-10-2.800-2.900-3.500Z";
  const starSvg = (n) => `<span class="su-stars" role="img" aria-label="${n} од">${[1, 2, 3].map((k) => `<svg viewBox="-11 -11 22 22" class="${k <= n ? "on" : ""}"><path d="${STAR}"/></svg>`).join("")}</span>`;
  const LOCK = '<svg viewBox="0 0 24 24" class="su-lock" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.600"/><rect x="4.500" y="10.500" width="15" height="11" rx="3" fill="currentColor"/></svg>';
  const BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5L8 12L15 19" fill="none" stroke="currentColor" stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ARROW = '<svg viewBox="0 0 64 24" aria-hidden="true"><path d="M12 12H48" stroke="currentColor" stroke-width="3.500" stroke-linecap="round"/><path d="M44 4L61 12L44 20L48 12Z" fill="currentColor"/><path d="M4 4L12 12L4 20M12 4L20 12L12 20" fill="none" stroke="#ffcf5a" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/></svg>';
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
  function steppe(id, y0, bottom) {
    return `<defs><linearGradient id="${id}s" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${y0}"><stop offset="0" stop-color="#86c5e6"/><stop offset=".6" stop-color="#c9e7ef"/><stop offset="1" stop-color="#fdeccb"/></linearGradient>
        <linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="0" y1="${y0}" x2="0" y2="${bottom}"><stop offset="0" stop-color="#bcd47c"/><stop offset="1" stop-color="#86b356"/></linearGradient></defs>
      <rect x="-1600" y="-900" width="4200" height="${y0 + 900}" fill="url(#${id}s)"/>
      <path d="${ridge(y0, 92, 300, 0.6, y0 + 4)}" fill="#a9bfdb" opacity=".75"/><path d="${ridge(y0, 48, 210, 2.1, y0 + 4)}" fill="#93b8a8" opacity=".8"/>
      <rect x="-1600" y="${y0}" width="4200" height="${bottom - y0 + 900}" fill="url(#${id}g)"/>`;
  }
  const bearAt = (mood, x, y, w) => window.Art.bear(mood).replace("<svg ", `<svg x="${x}" y="${y}" width="${w}" height="${(w * 260) / 220}" `);
  const face = (r) => `<circle r="${r}" fill="#fff"/><circle r="${r * 0.8}" fill="#2a6fc9"/><circle r="${r * 0.6}" fill="#fff"/><circle r="${r * 0.42}" fill="#e0502c"/><circle r="${r * 0.16}" fill="#ffcf5a"/>`;
  const bowArt = '<path d="M-5-36Q4-34 8-24Q20 0 8 24Q4 34-5 36" fill="none" stroke="#6d3314" stroke-width="7" stroke-linecap="round"/><path d="M9-20Q17 0 9 20" fill="none" stroke="#e8a24a" stroke-width="3" stroke-linecap="round"/><path d="M-5-36L-12 0L-5 36" fill="none" stroke="#fff" stroke-width="2"/>';
  const arrowArt = '<path d="M-28 0H12" stroke="#5a2f12" stroke-width="4.500" stroke-linecap="round"/><path d="M8-8L25 0L8 8L12 0Z" fill="#17324d"/><path d="M-34-7L-26 0L-34 7M-27-7L-19 0L-27 7" fill="none" stroke="#e0502c" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>';
  // Тоглоом сонгох картын зураг
  const card = `<svg viewBox="0 0 520 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${steppe("sc", 212, 300)}${cloud(330, 60, 0.6)}${window.Art.gerArt(268, 168, 0.5)}
      <path d="M204 206Q330 96 434 196" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="2 11" stroke-linecap="round"/>
      ${bearAt("aim", 92, 140, 118)}<g transform="translate(204 230) rotate(-38)">${bowArt}${arrowArt}</g>
      <path d="M440 218L424 280M440 218L456 280" stroke="#6d3314" stroke-width="6" stroke-linecap="round"/><g transform="translate(440 208)">${face(40)}</g></svg>`;

  /* opts: { id, grade, onXp(n) }. Буцаах функц нь цэвэрлэнэ. */
  function mount(box, opts) {
    const levels = window.SurLevels[opts.grade];
    let stop = () => {};

    function menu() {
      stop();
      const got = stars(opts.id, opts.grade);
      const top = Math.max(-1, ...Object.keys(got).map(Number));
      const total = Object.values(got).reduce((a, b) => a + b, 0);
      const here = levels.findIndex((_, i) => !got[i]); // одоо харвах үе
      // Хоёр хэмжээний зам: өргөн дэлгэцэд 6 × 2, утсанд 3 × 4
      const map = (cols, W, H, y0, first, gap, cls) => {
        const at = (i) => {
          const r = Math.floor(i / cols), c = i % cols;
          const q = r % 2 ? cols - 1 - c : c;
          return [W * ((q + 0.5) / cols) * 0.94 + W * 0.03, first + r * gap + (q % 2 ? -1 : 1) * gap * 0.11];
        };
        const pts = levels.map((_, i) => at(i));
        const road = pts.map(([x, y], i) => {
          if (!i) return `M${x} ${y}`;
          const [px, py] = pts[i - 1];
          if (Math.abs(px - x) > 1) return `C${(px + x) / 2} ${py} ${(px + x) / 2} ${y} ${x} ${y}`;
          const out = (x > W / 2 ? 1 : -1) * W * 0.07;
          return `C${px + out} ${py + gap * 0.2} ${x + out} ${y - gap * 0.2} ${x} ${y}`;
        }).join("");
        return `<div class="su-map ${cls}" style="aspect-ratio:${W}/${H}"><svg class="su-land" viewBox="0 0 ${W} ${H}" aria-hidden="true">${steppe(cls, y0, H)}${cols > 3 ? cloud(W * 0.56, y0 * 0.42, 0.75) : ""}${cloud(W * 0.9, y0 * 0.62, 0.5)}${window.Art.gerArt(W * 0.7, y0 - 44, 0.7)}
            <path d="${road}" fill="none" stroke="#6f9a43" stroke-width="30" stroke-linecap="round" opacity=".5"/><path d="${road}" fill="none" stroke="#f3e3b4" stroke-width="20" stroke-linecap="round"/></svg>
          ${levels.map((_, i) => {
            const open = i <= top + 2;
            const [x, y] = pts[i];
            return `<button type="button" data-lv="${i}" ${open ? "" : "disabled"} class="su-node${got[i] ? " done" : ""}${i === here ? " here" : ""}" style="left:${(x / W) * 100}%;top:${(y / H) * 100}%" aria-label="${i + 1}-р үе${open ? "" : ", түгжээтэй"}"><b>${open ? i + 1 : LOCK}</b>${got[i] ? starSvg(got[i]) : ""}${i === here ? `<i class="${x > W / 2 ? "l" : "r"}">${window.Art.bear("hi")}</i>` : ""}</button>`;
          }).join("")}</div>`;
      };
      box.innerHTML = `<section class="su-menu"><header><div><h1>Сур харваа</h1><p>${opts.grade}-р анги: ${ABOUT[opts.grade].replace(/ ([=+]) /g, "\u00a0$1\u00a0")}</p></div><span class="su-total"><svg viewBox="-11 -11 22 22" aria-hidden="true"><path d="${STAR}"/></svg>${total} / ${levels.length * 3}</span></header>
        ${map(6, 1200, 640, 236, 350, 180, "wide")}${map(3, 400, 760, 190, 270, 130, "tall")}</section>`;
      box.querySelectorAll("[data-lv]").forEach((b) => b.addEventListener("click", () => play(Number(b.dataset.lv))));
    }

    function play(i) {
      stop();
      const L = levels[i];
      const [fx0, fx1, fy0, fy1] = L.field;
      const U = 50, PL = L.mode === "pt" ? 130 : 108, PT = L.mode === "pt" ? 34 : 74;
      const W = (fx1 - fx0) * U + PL + 30, Hh = (fy1 - fy0) * U + PT + 52;
      const X = (x) => PL + (x - fx0) * U, Y = (y) => PT + (fy1 - y) * U;
      let n = K.begin(L);
      let left = L.t.map((_, k) => k);
      let misses = 0, hinted = false, flying = false, over = false, timer = 0;

      const grid = [];
      for (let x = fx0; x <= fx1; x += 1) grid.push(`<path d="M${X(x)} ${Y(fy1)}V${Y(fy0)}"/>`);
      for (let y = fy0; y <= fy1; y += 1) grid.push(`<path d="M${X(fx0)} ${Y(y)}H${X(fx1)}"/>`);
      const label = [];
      for (let x = fx0; x <= fx1; x += 1) if (x) label.push(`<text x="${X(x)}" y="${Y(0) + 21}" text-anchor="middle">${String(x).replace("-", "−")}</text>`);
      for (let y = fy0; y <= fy1; y += 1) if (y) label.push(`<text x="${X(0) - 9}" y="${Y(y) + 6}" text-anchor="end">${String(y).replace("-", "−")}</text>`);
      const target = ([x, y], k) => `<g class="su-t${L.hide ? " hide" : ""}" data-t="${k}" transform="translate(${X(x)} ${Y(y)})"><circle class="halo" r="31" fill="#ffcf5a"/><circle r="23.500" fill="#17324d"/>${face(21)}</g>`;
      // Хад: оргил нь яг хананы дээд цэг
      const rock = () => {
        const [x, lo, hi] = L.wall;
        const cx = X(x), t = Y(hi), b = Y(lo) + 44, h = b - t;
        return `<path d="M${cx} ${t}L${cx + 13} ${t + 20}L${cx + 11} ${t + h * 0.3}L${cx + 22} ${t + h * 0.42}L${cx + 20} ${t + h * 0.7}L${cx + 34} ${b}H${cx - 34}L${cx - 24} ${t + h * 0.74}L${cx - 22} ${t + h * 0.5}L${cx - 12} ${t + h * 0.36}L${cx - 14} ${t + 26}Z" fill="#8d7b74"/><path d="M${cx} ${t}L${cx + 13} ${t + 20}L${cx + 11} ${t + h * 0.3}L${cx + 22} ${t + h * 0.42}L${cx + 20} ${t + h * 0.7}L${cx + 34} ${b}H${cx + 4}L${cx - 3} ${t + h * 0.6}L${cx + 5} ${t + h * 0.34}Z" fill="#6a5a58"/><path d="M${cx} ${t}L${cx + 13} ${t + 20}L${cx + 2} ${t + 30}L${cx - 14} ${t + 26}Z" fill="#f7fbff"/>`;
      };
      const wall = L.wall ? rock() : "";
      const dots = L.dots ? `${L.join ? `<path d="M${L.dots.map((d) => `${X(d[0])} ${Y(d[1])}`).join("L")}" fill="none" stroke="#17233c" stroke-width="3" stroke-dasharray="7 7"/>` : ""}${L.dots.map((d) => `<circle cx="${X(d[0])}" cy="${Y(d[1])}" r="9" fill="#17233c" stroke="#fff" stroke-width="3"/>`).join("")}` : "";
      const ref = L.line ? `<path d="M${X(0)} ${Y(L.line[1])}L${X((fy1 - L.line[1]) / L.line[0])} ${Y(fy1)}" stroke="#6a3fa0" stroke-width="4" stroke-dasharray="10 9" fill="none"/>` : "";

      const bx = L.mode === "pt" ? X(fx0) - 32 : X(0); // нумны байрлал
      box.innerHTML = `<div class="su-play"><div class="su-hud"><button type="button" data-a="menu" aria-label="Үеүд рүү буцах">${BACK}</button><b>${i + 1}-р үе</b><span id="su-left"></span></div>
          <div class="su-board"><svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Координатын хавтгай">
            ${steppe("sb", Y(0), Hh)}${cloud(X(fx1) - 60, 52, 0.55)}${cloud(X(fx0) + 130, 96, 0.4)}${window.Art.gerArt(W + 26, Y(0) - 46, 0.75)}
            <g stroke="#fff" stroke-width="1.600" opacity=".62">${grid.join("")}</g>
            <g stroke="#17324d" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M${X(fx0)} ${Y(0)}H${W - 8}M${W - 18} ${Y(0) - 7}L${W - 7} ${Y(0)}L${W - 18} ${Y(0) + 7}"/><path d="M${X(0)} ${Y(fy0) + 8}V${PT - 25}M${X(0) - 7} ${PT - 15}L${X(0)} ${PT - 26}L${X(0) + 7} ${PT - 15}"/></g>
            ${ref}${dots}<g id="su-old"></g>${wall}
            <g class="su-num">${label.join("")}<text x="${W - 14}" y="${Y(0) - 14}" text-anchor="middle" class="ax">x</text><text x="${X(0) + 19}" y="${PT - 12}" text-anchor="middle" class="ax">y</text>${L.mode === "pt" ? `<text x="${X(0) - 9}" y="${Y(0) + 21}" text-anchor="end">0</text>` : ""}</g>
            ${L.t.map(target).join("")}<path id="su-glow" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".85"/><path id="su-now" fill="none" stroke="#e0502c" stroke-width="4.500" stroke-linecap="round"/>
            <g id="su-bear">${L.mode === "pt" ? "" : '<path d="M-92-1400V42M-42-1400V42" stroke="#8a5a2c" stroke-width="3"/><rect x="-102" y="38" width="80" height="11" rx="5" fill="#8a4f22"/><rect x="-102" y="38" width="80" height="4.500" rx="2.200" fill="#c98a4a"/>'}${bearAt("aim", -95, -68, 92)}<g id="su-bow">${bowArt}</g></g>
            <g id="su-arrow">${arrowArt}</g><g id="su-party"></g></svg></div>
          <div class="su-side"><p class="su-say">${tie(L.say)}</p>${L.eqs ? `<div class="su-sys">${L.eqs.map((e) => `<span>${e.replace(/[xy]/g, "<em>$&</em>")}</span>`).join("")}</div>` : ""}
            <div class="su-eq" id="su-eq" aria-live="polite" data-nomath></div>
            <div class="su-pads">${Object.keys(L.p).map((k) => `<div class="su-step"><button type="button" data-k="${k}" data-d="-1" aria-label="${k}-г багасгах"><svg viewBox="0 0 24 24"><path d="M5 12H19"/></svg></button><span><em>${k}</em><b id="su-v-${k}" data-nomath></b></span><button type="button" data-k="${k}" data-d="1" aria-label="${k}-г ихэсгэх"><svg viewBox="0 0 24 24"><path d="M5 12H19M12 5V19"/></svg></button></div>`).join("")}</div>
            <button type="button" class="su-fire" id="su-fire">Харвах ${ARROW}</button>
            <div class="su-log" id="su-log" aria-live="polite">${L.mode === "pt" ? "Сум тавих цэгийнхээ координатыг тохируул." : "Сум тэгшитгэлийнхээ графикаар ниснэ."}</div>
            <button type="button" class="su-hint" data-a="hint">Санаа авах</button></div></div>`;
      const $ = (q) => box.querySelector(q);
      const log = (t, bad) => { const l = $("#su-log"); l.innerHTML = t; l.classList.toggle("bad", Boolean(bad)); };
      const arrow = $("#su-arrow"), bow = $("#su-bow"), now = $("#su-now"), glow = $("#su-glow"), bearG = $("#su-bear");
      const trace = (d) => [now, glow].forEach((p) => (d ? p.setAttribute("d", d) : p.removeAttribute("d")));
      const best = () => Math.min(hinted ? 2 : 3, misses === 0 ? 3 : misses === 1 ? 2 : 1); // одоо онвол авах од
      const place = (px, py, deg) => { arrow.style.transform = `translate(${px}px, ${py}px) rotate(${deg}deg)`; };
      const put = (x, y, deg) => place(X(x), Y(y), deg);

      // Баавгай нумаа сумны гарах өндөрт аваачиж, нисэх чиглэл рүү нь эргүүлнэ
      function rest() {
        const v = K.val(L, n);
        let y = 0, deg;
        if (L.mode === "pt") deg = (Math.atan2(Y(v.y) - Y(0), X(v.x) - bx) * 180) / Math.PI;
        else {
          const f = K.fn(v);
          y = Math.max(fy0, Math.min(fy1, f(0)));
          deg = (-Math.atan((f(0.001) - f(0)) / 0.001) * 180) / Math.PI;
        }
        bearG.style.transform = `translate(${bx}px, ${Y(y)}px)`;
        bow.style.transform = `rotate(${deg}deg)`;
        arrow.classList.add("rest");
        place(bx, Y(y), deg);
      }
      function draw() {
        const v = K.val(L, n);
        $("#su-eq").innerHTML = equation(L, v);
        Object.keys(L.p).forEach((k) => {
          $(`#su-v-${k}`).innerHTML = num(v[k]);
          $(`[data-k="${k}"][data-d="-1"]`).disabled = n[k] <= L.p[k][0];
          $(`[data-k="${k}"][data-d="1"]`).disabled = n[k] >= L.p[k][1];
        });
        $("#su-left").innerHTML = starSvg(best());
        rest();
      }
      const change = (k, d) => {
        if (flying || over) return;
        const [a, b] = L.p[k];
        n = { ...n, [k]: Math.max(a, Math.min(b, n[k] + d)) };
        trace();
        draw();
      };

      function why(r) {
        if (r.why === "wall") return "Сум хананд тусчихлаа.";
        if (r.why === "need") return L.need.peak ? "Бай онолоо, гэхдээ хамгийн өндөр цэг нь байн дээр биш байна." : "Бай онолоо, гэхдээ тасархай шулуунтай параллель биш байна.";
        if (L.mode === "pt") {
          const swapped = left.some((k) => L.t[k][0] === r.v.y && L.t[k][1] === r.v.x) && r.v.x !== r.v.y;
          if (swapped) return "x, y хоёрыг сольчихжээ. Эхэнд нь x (хэвтээ), дараа нь y (босоо) бичнэ.";
          return `Сум (${num(r.v.x)}; ${num(r.v.y)}) цэгт туслаа. Энд бай алга.`;
        }
        const k = left.find((q) => !r.hit.includes(q));
        const [tx, ty] = L.t[k];
        if (r.end < tx - 1e-6) return `Сум байд хүрэлгүй талбайгаас ${r.f(r.end) > 0 ? "дээш" : "доош"} гарчихлаа.`;
        return `x = ${num(tx)} үед сум y = ${num(r.f(tx))} дээр байлаа. Бай нь y = ${num(ty)} дээр.`;
      }

      function fire() {
        if (flying || over) return;
        flying = true;
        arrow.classList.remove("rest");
        const r = K.shoot(L, n, left);
        const far = L.mode === "pt" ? [r.v.x, r.v.y] : null;
        // Замын цэгүүд: цэг рүү шулуунаар, функцээр бол графикаар
        const path = [];
        const sx = fx0 - 32 / U;
        if (far) for (let s = 0; s <= 40; s += 1) path.push([sx + ((far[0] - sx) * s) / 40, (far[1] * s) / 40]);
        else for (let s = 0; s <= 90; s += 1) { const x = (r.end * s) / 90; path.push([x, r.f(x)]); }
        const d = (m) => `M${path.slice(0, m + 1).map(([x, y]) => `${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join("L")}`;
        const show = (m) => {
          const a = path[Math.max(0, m - 1)], b = path[Math.max(1, m)] || path[0];
          const p = path[m];
          put(p[0], p[1], (Math.atan2(Y(b[1]) - Y(a[1]), X(b[0]) - X(a[0])) * 180) / Math.PI || 0);
          if (!far) trace(d(m));
          r.hit.forEach((k) => { if (far ? m === path.length - 1 : p[0] >= L.t[k][0] - 1e-6) box.querySelector(`[data-t="${k}"]`).classList.add("hit"); });
        };
        box.querySelectorAll(".su-step button, #su-fire").forEach((b) => { b.disabled = true; });
        const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const t0 = Date.now(), ms = calm ? 0 : far ? 450 : 350 + 800 * (r.end / fx1);
        timer = setInterval(() => {
          const q = ms ? Math.min(1, (Date.now() - t0) / ms) : 1;
          show(Math.round(q * (path.length - 1)));
          if (q < 1) return;
          clearInterval(timer);
          flying = false;
          done(r, d(path.length - 1), far);
        }, 16);
      }

      function done(r, d, far) {
        $("#su-fire").disabled = false;
        if (r.why === "ok") {
          left = left.filter((k) => !r.hit.includes(k));
          if (!left.length) { win(); return; }
          log("<b>Онолоо!</b> Дараагийн байгаа харва.");
          draw();
          return;
        }
        misses += 1;
        log(why(r), true);
        if (L.mode === "f") box.querySelectorAll(".su-t.hit").forEach((t) => t.classList.remove("hit"));
        const old = $("#su-old");
        old.insertAdjacentHTML("beforeend", far ? `<path class="mark" d="M${X(far[0]) - 7} ${Y(far[1]) - 7}l14 14m0-14l-14 14"/>` : `<path d="${d}"/>`);
        while (old.children.length > 3) old.firstElementChild.remove();
        trace();
        draw();
      }

      function hint() { if (over) return; hinted = true; $("#su-left").innerHTML = starSvg(best()); log(tie(L.hint)); }

      function win() {
        over = true;
        const got = best();
        const first = save(opts.id, opts.grade, i, got);
        if (first) opts.onXp(10);
        $("#su-fire").disabled = true;
        log("<b>Онолоо!</b>");
        const last = i === levels.length - 1;
        // Байнаас хадаг, цаас цацарна
        $("#su-party").innerHTML = L.t.map(([x, y]) => Array.from({ length: 14 }, (_, k) => {
          const a = (k / 14) * Math.PI * 2, r = 62 + (k % 3) * 26;
          return `<rect x="${X(x) - 4}" y="${Y(y) - 7}" width="8" height="14" rx="2" fill="${["#ffcf5a", "#e0502c", "#2a6fc9", "#fff"][k % 4]}" style="--x:${Math.round(Math.cos(a) * r)}px;--y:${Math.round(Math.sin(a) * r)}px;--r:${k * 70}deg"/>`;
        }).join("")).join("");
        const e = document.createElement("div");
        e.className = "su-win";
        e.setAttribute("role", "dialog");
        e.setAttribute("aria-label", "Үе дууслаа");
        e.innerHTML = `${window.Art.bear("yay")}<h2>${got === 3 ? "Мэргэн харваа!" : "Онолоо!"}</h2>${starSvg(got)}<p>${misses ? `${misses} сум алдсан` : "Нэг ч сум алдсангүй"}${first ? ", +10 XP" : ""}</p>${hinted && !misses ? "<p>Санаа аваагүй бол 3 од авна.</p>" : ""}
          <button type="button" class="su-fire" data-w="next">${last ? "Үеүд рүү буцах" : "Дараагийн үе"}</button><button type="button" class="su-hint" data-w="again">Дахин харвах</button>`;
        $(".su-side").replaceChildren(e);
        e.querySelector('[data-w="next"]').addEventListener("click", () => (last ? menu() : play(i + 1)));
        e.querySelector('[data-w="again"]').addEventListener("click", () => play(i));
        e.scrollIntoView({ block: "nearest" });
        e.querySelector('[data-w="next"]').focus({ preventScroll: true });
      }

      // Товчийг дараад барихад тоо үргэлжлэн өөрчлөгдөнө
      let held = 0;
      const free = () => { clearInterval(held); clearTimeout(held); held = 0; };
      box.querySelectorAll("[data-k]").forEach((b) => {
        const go = () => change(b.dataset.k, Number(b.dataset.d));
        b.addEventListener("click", (e) => { if (e.detail === 0) go(); });
        b.addEventListener("pointerdown", (e) => { if (e.button) return; go(); free(); held = setTimeout(() => { held = setInterval(go, 130); }, 420); });
        ["pointerup", "pointerleave", "pointercancel"].forEach((t) => b.addEventListener(t, free));
        b.addEventListener("contextmenu", (e) => e.preventDefault());
      });
      $("#su-fire").addEventListener("click", fire);
      $('[data-a="menu"]').addEventListener("click", menu);
      $('[data-a="hint"]').addEventListener("click", hint);
      draw();
      box.scrollIntoView({ block: "nearest" });
      stop = () => { clearInterval(timer); free(); stop = () => {}; };
    }

    menu();
    return () => stop();
  }

  window.Sur = { card, mount, stars, count: (g) => window.SurLevels[g].length };
})();
