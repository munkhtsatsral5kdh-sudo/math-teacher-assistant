/* «Баавгай инженер»: физикийн тоглоом. 6: толь, 7: нягт, 8: хөшүүрэг, 9: хэлхээ. Дүрэм нь engcore.js, үе нь englevels.js. */
(function () {
  const K = window.EngCore;
  const { starSvg, BACK, steppe, cloud, engBear, INK } = window.GameArt;
  const KEY = "mta_eng"; // { сурагчийн id: { анги: { үе: од } } }
  const ABOUT = { 6: "гэрлийн ойлт, өнгөний нийлбэр", 7: "нягт, хөвөх ба живэх нөхцөл", 8: "хөшүүрэг, хүчний момент", 9: "Омын хууль, цуваа ба зэрэгцээ хэлхээ" };
  const GO = { light: "Гэрэл асаах", float: "Шингэнд хийх", lever: "Тулгуурыг авах", circ: "Хэлхээг залгах" };
  const FIRST = { light: "Толин дээр дарахад эргэнэ.", float: "Тоог тохируулаад хайрцгаа шингэнд хий.", lever: "Хөшүүргийн өөрийнх нь жинг тооцохгүй.", circ: "Үүсгүүрийн дотоод эсэргүүцлийг тооцохгүй." };
  const UNIT = { m: "г", V: "см³", r: "г/⁠см³", F: "Н", d: "м", U: "В", R: "Ω" };
  const RGB = { 1: "#ff4040", 2: "#35d85f", 3: "#ffd92e", 4: "#3f8cff", 5: "#f055e0", 6: "#32dbe6", 7: "#fff3b0" };
  const NAME = { 1: "улаан", 2: "ногоон", 3: "шар", 4: "хөх", 5: "ягаан", 6: "оюу", 7: "цагаан" };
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
  const num = (x) => String(Math.round(x * 100) / 100).replace(".", ",").replace("-", "−");
  const exact = (v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6;
  const cap = (t) => t[0].toUpperCase() + t.slice(1);
  const sub = (k) => `<em>${k[0] === "r" ? "ρ" : k[0]}</em>${k[1] ? `<sub>${k[1]}</sub>` : ""}`;
  const T = (x, y, s, text, extra = "") => `<text x="${x}" y="${y}" font-size="${s}" text-anchor="middle" ${extra}>${text}</text>`;

  /* ---------- 6: толь, гэрэл ---------- */
  const light = {
    draw(L, n) {
      const C = 90, X = (x) => 35 + x * C + C / 2, Y = (y) => 35 + y * C + C / 2;
      const tiles = [];
      for (let y = 0; y < L.h; y += 1) for (let x = 0; x < L.w; x += 1) tiles.push(`<rect x="${X(x) - 42}" y="${Y(y) - 42}" width="84" height="84" rx="16" fill="${(x + y) % 2 ? "#23407f" : "#284a8f"}"/>`);
      const rock = ([x, y]) => `<g transform="translate(${X(x)} ${Y(y)})"><path d="M-34 32L-38 2L-22-26L4-36L30-18L38 14L30 32Z" fill="#8c84a8" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M4-36L30-18L38 14L30 32H2L12-2Z" fill="#665d87"/><path d="M-22-26L4-36L12-2L-12 2Z" fill="#b1aaca"/></g>`;
      const lamp = ([x, y, dx, , c]) => `<g transform="translate(${X(x)} ${Y(y)}) scale(${dx} 1)"><path d="M-36-13H4L24-27V27L4 13H-36Z" fill="#ffcf5a" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M4-13V13" stroke="${INK}" stroke-width="4"/><rect x="-26" y="-5" width="18" height="10" rx="5" fill="${INK}"/><ellipse cx="24" cy="0" rx="8" ry="25" fill="${RGB[c]}" stroke="${INK}" stroke-width="4"/></g>`;
      const gem = ([x, y, c], i) => `<g data-gem="${i}" class="en-gem" transform="translate(${X(x)} ${Y(y)})"><circle class="glow" r="60" fill="${RGB[c]}"/><path d="M-18-32H18L36-8L0 36L-36-8Z" fill="${RGB[c]}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M-36-8H36M-18-32L-12-8L0 36L12-8L18-32" fill="none" stroke="${INK}" stroke-width="3" opacity=".45"/><path d="M-18-32H2L-12-8H-36Z" fill="#fff" opacity=".4"/></g>`;
      const mir = ([x, y], i) => `<g data-mir="${i}" class="en-mir" role="button" tabindex="0" aria-label="Толь ${i + 1}" transform="translate(${X(x)} ${Y(y)})"><rect x="-42" y="-42" width="84" height="84" rx="16" fill="#3f63b4" stroke="#8fb2ff" stroke-width="3"/><g class="turn" style="transform:rotate(${n[i] ? 45 : -45}deg)"><rect x="-42" y="-9" width="84" height="18" rx="9" fill="#ffcf5a" stroke="${INK}" stroke-width="4"/><rect x="-35" y="-4.500" width="70" height="9" rx="4.500" fill="#e6fbff"/></g></g>`;
      return { box: [L.w * C + 70, L.h * C + 70], back: "#152a5e", svg: `${tiles.join("")}${(L.walls || []).map(rock).join("")}${L.t.map(gem).join("")}${L.m.map(mir).join("")}<g id="en-beam" pointer-events="none"></g>${L.src.map(lamp).join("")}`, X, Y };
    },
    act(L, r, $, scene) {
      $("#en-beam").innerHTML = r.beams.map(({ c, path }) => {
        const d = `M${path.map(([x, y]) => `${scene.X(x)} ${scene.Y(y)}`).join("L")}`;
        return [[18, RGB[c], 0.3], [8, RGB[c], 1], [3, "#fff", 0.9]].map(([w, s, o]) => `<path d="${d}" pathLength="1" class="en-ray" fill="none" stroke="${s}" stroke-width="${w}" opacity="${o}" stroke-linejoin="round" stroke-linecap="round"/>`).join("");
      }).join("");
      return 900;
    },
    after(L, r, $) { L.t.forEach((t, i) => $(`[data-gem="${i}"]`).classList.toggle("lit", r.got[i] === t[2])); },
    clear(L, $) { $("#en-beam").innerHTML = ""; L.t.forEach((_, i) => $(`[data-gem="${i}"]`).classList.remove("lit")); },
    why(L, r) {
      const i = L.t.findIndex((t, k) => r.got[k] !== t[2]);
      const want = L.t[i][2];
      if (r.got[i]) return `Болорт ${NAME[r.got[i]]} гэрэл хүрлээ. ${cap(NAME[want])} гэрэл хэрэгтэй.`;
      return want === 7 ? "Гэрэл болорт хүрсэнгүй. Цацраг хаашаа эргэснийг хар." : `Болорт гэрэл хүрсэнгүй. ${cap(NAME[want])} гэрэл хэрэгтэй.`;
    },
  };

  /* ---------- 7: нягт ---------- */
  const crate = (q) => `<rect x="${-q}" y="${-q}" width="${q * 2}" height="${q * 2}" rx="11" fill="#d98b3f" stroke="${INK}" stroke-width="5"/><path d="M${9 - q} ${9 - q}L${q - 9} ${q - 9}M${q - 9} ${9 - q}L${9 - q} ${q - 9}" stroke="#b8702c" stroke-width="7" stroke-linecap="round"/>`;
  const egg = (q) => `<ellipse rx="${q * 0.86}" ry="${q}" fill="#fff3dc" stroke="${INK}" stroke-width="5"/><path d="M${-q * 0.5} ${-q * 0.3}Q${-q * 0.4} ${-q * 0.68} ${-q * 0.1} ${-q * 0.76}" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`;
  const float = {
    top: 190, bottom: 534,
    h(L) { return (this.bottom - this.top) / L.liq.length; },
    side: (V) => 44 + Math.cbrt(V) * 7.4,
    y(L, o, liq) { // биеийн төвийн y
      const s = this.side(o.V), h = this.h(L);
      if (typeof o.at === "string") return this.top + h * (Number(o.at[1]) + 0.5);
      if (o.at === L.liq.length) return this.bottom - s / 2;
      // Архимедийн хууль: доод шингэнд живэх хэсэг = (ρ − ρ дээд) : (ρ доод − ρ дээд), агаарын нягтыг 0 гэж авна
      const up = o.at ? liq[o.at - 1][1] : 0;
      return this.top + h * o.at + s * ((o.d - up) / (liq[o.at][1] - up) - 0.5);
    },
    draw(L) {
      const { top } = this, h = this.h(L);
      const layers = L.liq.map(([name, d, c], i) => {
        const y = top + h * i, m = y + h / 2;
        return `<rect x="222" y="${y}" width="386" height="${h + 1}" fill="${c}" opacity=".82"/><path d="M222 ${y}Q270 ${y - 9} 318 ${y}T415 ${y}T511 ${y}T608 ${y}" fill="none" stroke="#fff" stroke-width="4" opacity=".75"/><rect x="622" y="${m - 29}" width="150" height="58" rx="16" fill="${INK}"/>${T(697, m - 5, 19, name, 'fill="#fff"')}<text id="en-liq${i}" x="697" y="${m + 18}" font-size="18" text-anchor="middle" fill="#ffcf5a">${d === null ? "" : `${num(d)} г/⁠см³`}</text>`;
      }).join("");
      const bub = [[250, 480, 7], [270, 440, 5], [585, 470, 8], [572, 420, 5], [246, 380, 4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".45"/>`).join("");
      const tank = "M218 132V528a14 14 0 0 0 14 14H598a14 14 0 0 0 14-14V132";
      return {
        box: [800, 590], back: "#0f6f86", xs: L.obj.length > 1 ? [330, 500] : [415],
        svg: `<circle cx="415" cy="250" r="420" fill="#1b93a3" opacity=".55"/><rect x="-1500" y="540" width="4000" height="900" fill="#0a4f66"/><rect x="-1500" y="540" width="4000" height="9" fill="#1fa7b0"/>
          ${engBear("think", 20, 326, 176)}${layers}${bub}<g id="en-goal"></g>${L.obj.map((_, i) => `<g id="en-o${i}" class="en-box"></g>`).join("")}
          <path d="${tank}" fill="none" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><path d="${tank}" fill="none" stroke="#d8f6ff" stroke-width="6" stroke-linecap="round"/><path d="M240 210V470" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".4"/>`,
      };
    },
    sync(L, n, $, scene) { // хайрцаг шингэний дээр дүүжлэгдэнэ
      const r = K.run(L, n);
      r.obj.forEach((o, i) => {
        const s = this.side(o.V), q = s / 2, g = $(`#en-o${i}`);
        g.innerHTML = `<path class="rope" d="M0 -1400V${-q}" stroke="#ffe0a0" stroke-width="5"/>${"r" in L.p ? egg(q) : crate(q)}${T(0, 1, 20, `${num(o.m)} г`, 'class="en-lab"')}${T(0, 22, 16, `${num(o.V)} см³`, 'class="en-lab"')}${L.obj.length > 1 ? `<circle cx="${2 - q}" cy="${2 - q}" r="14" fill="#ffcf5a" stroke="${INK}" stroke-width="4"/>${T(2 - q, 8 - q, 17, i + 1, `fill="${INK}"`)}` : ""}`;
        g.classList.remove("in");
        g.style.transform = `translate(${scene.xs[i]}px, 92px)`;
      });
      $("#en-goal").innerHTML = r.obj.map((o, i) => {
        const s = this.side(o.V) + 8, y = typeof o.goal === "number" && o.goal < L.liq.length ? this.top + this.h(L) * o.goal : this.y(L, { ...o, at: o.goal }, r.liq);
        return `<rect x="${scene.xs[i] - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" rx="14" fill="#fff" fill-opacity=".16" stroke="#fff" stroke-width="4" stroke-dasharray="11 9"/>`;
      }).join("");
      if ("r" in L.p) $("#en-liq0").textContent = `${num(n.r)} г/⁠см³`;
    },
    act(L, r, $, scene) {
      r.obj.forEach((o, i) => { const g = $(`#en-o${i}`); g.getBoundingClientRect(); g.classList.add("in"); g.style.transform = `translate(${scene.xs[i]}px, ${this.y(L, o, r.liq)}px)`; });
      return 1300;
    },
    after(L, r, $) { if (r.ok) $("#en-goal").innerHTML = ""; },
    eq: (L, n) => (L.obj.length > 1 ? "ρ = m : V" : `ρ = <b>${num(L.obj[0].m ?? n.m1)}</b> : <b>${num(L.obj[0].V ?? n.V1)}</b>`),
    why(L, r) {
      const i = r.obj.findIndex((o) => o.at !== o.goal), o = r.obj[i];
      const deep = (a) => (typeof a === "string" ? Number(a[1]) + 0.5 : a);
      const did = o.at === 0 ? "хөвж гарлаа" : o.at === r.liq.length ? "ёроолд живлээ" : typeof o.at === "string" ? "шингэн дотор хөвж зогслоо" : `${r.liq[o.at - 1][0].toLowerCase()}, ${r.liq[o.at][0].toLowerCase()} хоёрын зааг дээр тогтлоо`;
      const more = "r" in L.p ? "Давс нэмж, шингэний нягтыг өсгө." : deep(o.at) > deep(o.goal) ? "Нягтыг нь багасга." : "Нягтыг нь ихэсгэ.";
      return `${L.obj.length > 1 ? `${i + 1}-р хайрцгийн н` : "Н"}ягт ρ = ${num(o.m)} : ${num(o.V)} ${exact(o.d) ? "=" : "≈"} ${num(o.d)} г/⁠см³ тул ${did}. ${more}`;
    },
  };

  /* ---------- 8: хөшүүрэг ---------- */
  const lever = {
    x: (s, d) => s * d * 54,
    load(F, x, mine) {
      const h = Math.min(34 + Math.sqrt(F) * 3.1, 92);
      return `<g transform="translate(${x} 0)"><rect x="${-h / 2}" y="${-h - 13}" width="${h}" height="${h}" rx="12" fill="${mine ? "#ff7a45" : "#4a74d8"}" stroke="${INK}" stroke-width="5"/><path d="M${-h / 2 + 11} ${-h - 2}H${h / 2 - 16}" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".5"/>${T(0, -h / 2 - 4, h > 60 ? 23 : 19, F, 'class="en-lab"')}</g>`;
    },
    draw() {
      const ticks = [-1, 1].map((s) => [1, 2, 3, 4, 5, 6].map((d) => `<path d="M${this.x(s, d)} -9V9" stroke="${INK}" stroke-width="4"/>${T(this.x(s, d), 37, 20, d, 'class="en-lab"')}`).join("")).join("");
      return {
        box: [800, 560], back: "#4c9440",
        svg: `${steppe("ev", 360, 560)}${cloud(640, 70, 0.7)}${cloud(170, 96, 0.5)}<path d="M-1500 470Q200 430 420 468T2300 450V1500H-1500Z" fill="#4c9440"/>
          ${engBear("hi", 24, 362, 144)}<path d="M400 316L452 476H348Z" fill="#8c84a8" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M400 316L452 476H410Z" fill="#665d87"/>
          <g id="en-prop"><path d="M208 324V478M682 324V478" stroke="${INK}" stroke-width="20" stroke-linecap="round"/><path d="M208 324V478M682 324V478" stroke="#ffcf5a" stroke-width="10" stroke-linecap="round"/></g>
          <g transform="translate(400 310)"><g id="en-beam2"><rect x="-356" y="-13" width="712" height="26" rx="13" fill="#d98b3f" stroke="${INK}" stroke-width="5"/><path d="M-340 -5H340" stroke="#ffc98a" stroke-width="5" stroke-linecap="round"/>${ticks}<g id="en-loads"></g></g><circle r="13" fill="#ffcf5a" stroke="${INK}" stroke-width="5"/></g>${T(400, 530, 20, "Жин: ньютон (Н), зай: метр (м)", 'fill="#fff"')}`,
      };
    },
    sync(L, n, $) {
      const r = K.run(L, n);
      $("#en-loads").innerHTML = L.L.map(([F, d]) => this.load(F, this.x(-1, d))).join("") + r.right.map(([F, d], i) => this.load(F, this.x(1, d), i === r.right.length - 1)).join("");
      $("#en-beam2").style.transform = "rotate(0deg)";
      $("#en-prop").classList.remove("off");
    },
    act(L, r, $) { $("#en-prop").classList.add("off"); $("#en-beam2").style.transform = `rotate(${r.side * 11}deg)`; return 1000; },
    eq: (L, n) => { const v = { ...L.v, ...n }; return `M = <b>${num(v.F)}</b> · <b>${num(v.d)}</b>`; },
    why: (L, r) => `Зүүн момент ${num(r.a)} Н·м, баруун момент ${num(r.b)} Н·м. ${r.side < 0 ? "Зүүн" : "Баруун"} тал нь доошиллоо.`,
  };

  /* ---------- 9: хэлхээ ---------- */
  const circ = {
    draw(L) {
      const w = (d) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="14" stroke-linejoin="round" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#ffb13d" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>`;
      const flow = (d) => `<path class="en-flow" d="${d}" fill="none" stroke="#fff6b8" stroke-width="7" stroke-linecap="round"/>`;
      const res = (x, y, i, up) => {
        const r = `x="${up ? -26 : -58}" y="${up ? -58 : -26}" width="${up ? 52 : 116}" height="${up ? 116 : 52}" rx="10"`;
        const side = up ? [44, 8, "start"] : [0, -38, "middle"];
        return `<g transform="translate(${x} ${y})"><rect ${r} fill="#fff" stroke="${INK}" stroke-width="6"/><rect class="hot" ${r} fill="#ff6a3d"/><text text-anchor="middle" y="8" font-size="23" class="en-ink" ${up ? 'transform="rotate(-90)"' : ""} id="en-r${i}"></text><text x="${side[0]}" y="${side[1]}" text-anchor="${side[2]}" font-size="24" fill="#fff">R${["", "₁", "₂", "₃"][i]}</text></g>`;
      };
      const meter = (x, y, t, id) => `<circle cx="${x}" cy="${y}" r="42" fill="#fff" stroke="${INK}" stroke-width="6"/>${T(x, y - 8, 21, t, 'fill="#d2431f"')}<text id="${id}" x="${x}" y="${y + 21}" text-anchor="middle" font-size="21" class="en-ink">0</text>`;
      const bat = `<rect x="66" y="262" width="84" height="46" fill="#1c4f86"/><path d="M62 258H154" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><path d="M62 258H154" stroke="#ff5a3c" stroke-width="8" stroke-linecap="round"/><path d="M82 310H134" stroke="${INK}" stroke-width="21" stroke-linecap="round"/><path d="M82 310H134" stroke="#9fd0ff" stroke-width="13" stroke-linecap="round"/>${T(40, 266, 27, "+", 'fill="#fff"')}${T(40, 318, 27, "−", 'fill="#fff"')}<text id="en-u" x="200" y="294" text-anchor="middle" font-size="27" fill="#ffcf5a"></text>`;
      let wires, parts, volt = "";
      if (L.kind === "par") {
        wires = ["M108 250V110H500V450H108V318", "M500 110H660V450H500"];
        parts = res(500, 280, 1, true) + res(660, 280, 2, true);
      } else if (L.kind === "mix") {
        wires = ["M108 250V110H540V450H108V318", "M540 110H680V450H540"];
        parts = res(420, 110, 1) + res(540, 285, 2, true) + res(680, 285, 3, true);
      } else {
        wires = ["M108 250V110H660V450H108V318"];
        const cnt = ["R1", "R2", "R3"].filter((k) => k in L.p || k in L.v).length;
        parts = { 1: [[660, 280, true]], 2: [[470, 110], [660, 280, true]], 3: [[470, 110], [660, 280, true], [470, 450]] }[cnt].map(([x, y, up], i) => res(x, y, i + 1, up)).join("");
      }
      // Вольтметрийг хэмжих эсэргүүцэлтэй зэрэгцээ холбоно
      if ("U1" in L.goal) volt = w("M390 110V215H550V110") + meter(470, 215, "V", "en-v");
      if ("U2" in L.goal) volt = w("M660 195H545V365H660") + meter(545, 280, "V", "en-v");
      return { box: [780, 550], back: "#1c4f86", svg: `<circle cx="390" cy="270" r="430" fill="#2a69ab" opacity=".5"/>${wires.map(w).join("")}${wires.map(flow).join("")}${volt}${bat}${meter(268, 110, "A", "en-a")}${parts}${engBear("think", 258, 246, 132)}` };
    },
    sync(L, n, $) {
      const v = { ...L.v, ...n };
      $("#en-u").textContent = `${num(v.U)} В`;
      ["R1", "R2", "R3"].forEach((k, i) => { const e = $(`#en-r${i + 1}`); if (e) e.textContent = `${num(v[k])} Ω`; });
      $(".en-svg").classList.remove("on");
      $("#en-a").textContent = "0";
      if ($("#en-v")) $("#en-v").textContent = "0";
    },
    act(L, r, $) {
      const s = $(".en-svg");
      s.classList.add("on");
      s.style.setProperty("--t", `${Math.max(0.25, Math.min(3, 1.6 / r.I))}s`);
      s.style.setProperty("--hot", Math.min(0.85, r.P / 90));
      $("#en-a").textContent = num(r.I);
      if ($("#en-v")) $("#en-v").textContent = num("U1" in L.goal ? r.U1 : r.U2);
      return 1100;
    },
    eq: (L) => ("P" in L.goal ? "P = U · I" : "I = U : R"),
    why(L, r) {
      const q = (v) => (exact(v) ? "=" : "≈");
      const out = [];
      if ("I" in L.goal) out.push(`Гүйдэл I ${q(r.I)} ${num(r.I)} А, хэрэгтэй нь ${num(L.goal.I)} А.`);
      if ("P" in L.goal) out.push(`Чадал P ${q(r.P)} ${num(r.P)} Вт, хэрэгтэй нь ${num(L.goal.P)} Вт.`);
      ["U1", "U2"].forEach((k) => { if (k in L.goal) out.push(`R${k === "U1" ? "₁" : "₂"} дээр ${num(r[k])} В унав, хэрэгтэй нь ${num(L.goal[k])} В.`); });
      return out.join(" ");
    },
  };
  const KIND = { light, float, lever, circ };

  /* opts: { id, grade, onXp(n) }. Буцаах функц нь цэвэрлэнэ. */
  function mount(box, opts) {
    const levels = window.EngLevels[opts.grade];
    let stop = () => {};
    function menu() {
      stop();
      window.GameArt.menu(box, { title: ["Баавгай инженер"], about: `${opts.grade}-р анги: ${ABOUT[opts.grade]}`, got: stars(opts.id, opts.grade), count: levels.length, theme: "aqua", play });
    }

    function play(i) {
      stop();
      const L = levels[i], V = KIND[L.k];
      let n = K.begin(L);
      let misses = 0, hinted = false, busy = false, over = false, shown = false, timer = 0, held = 0;
      const scene = V.draw(L, n);
      const keys = L.p ? Object.keys(L.p) : [];
      const label = (k) => (L.obj && L.obj.length < 2 ? sub(k[0]) : sub(k));
      box.innerHTML = `<div class="su-play en-play"><div class="su-hud"><button type="button" data-a="menu" aria-label="Үеүд рүү буцах">${BACK}</button><b>${i + 1}-р үе</b><span id="su-left"></span></div>
          <div class="su-board" style="background:${scene.back}"><svg viewBox="0 0 ${scene.box.join(" ")}" class="en-svg" role="group" aria-label="Туршилтын талбай">${scene.svg}</svg></div>
          <div class="su-side"><p class="su-say">${L.say}</p>${V.eq ? '<div class="su-eq" id="su-eq" data-nomath></div>' : ""}
            <div class="su-pads">${keys.map((k) => `<div class="su-step"><button type="button" data-k="${k}" data-d="-1" aria-label="${k}-г багасгах"><svg viewBox="0 0 24 24"><path d="M5 12H19"/></svg></button><span>${label(k)}<b id="en-v-${k}" data-nomath></b></span><button type="button" data-k="${k}" data-d="1" aria-label="${k}-г ихэсгэх"><svg viewBox="0 0 24 24"><path d="M5 12H19M12 5V19"/></svg></button></div>`).join("")}</div>
            <button type="button" class="su-fire" id="en-go">${GO[L.k]}</button>
            <div class="su-log" id="su-log" aria-live="polite" data-nomath>${FIRST[L.k]}</div><button type="button" class="su-hint" data-a="hint">Санаа авах</button></div></div>`;
      const $ = (q) => box.querySelector(q);
      const log = (t, bad) => { const l = $("#su-log"); l.textContent = t; l.classList.toggle("bad", Boolean(bad)); };
      const best = () => Math.min(hinted ? 2 : 3, misses === 0 ? 3 : misses === 1 ? 2 : 1); // одоо бүтвэл авах од
      const draw = () => {
        keys.forEach((k) => {
          $(`#en-v-${k}`).innerHTML = `${num(n[k])}<small> ${UNIT[k[0]]}</small>`;
          $(`[data-k="${k}"][data-d="-1"]`).disabled = busy || n[k] <= L.p[k][0];
          $(`[data-k="${k}"][data-d="1"]`).disabled = busy || n[k] >= L.p[k][1];
        });
        if (V.eq) $("#su-eq").innerHTML = V.eq(L, n);
        $("#su-left").innerHTML = starSvg(best());
      };
      const fresh = () => { if (V.sync) V.sync(L, n, $, scene); else V.clear(L, $); shown = false; };
      const change = (k, d) => {
        if (busy || over) return;
        const [a, b, s] = L.p[k];
        n = { ...n, [k]: K.round(Math.max(a, Math.min(b, n[k] + d * s))) };
        fresh();
        draw();
      };
      const flip = (m) => {
        if (busy || over) return;
        n[m] = 1 - n[m];
        $(`[data-mir="${m}"] .turn`).style.transform = `rotate(${n[m] ? 45 : -45}deg)`;
        if (shown) fresh();
      };
      function go() {
        if (busy || over) return;
        busy = true;
        if (shown) fresh();
        const r = K.run(L, n);
        draw();
        $("#en-go").disabled = true;
        // Зураг эхлэх байрандаа орсны дараа хөдөлнө
        timer = setTimeout(() => {
          const ms = V.act(L, r, $, scene);
          timer = setTimeout(() => {
            busy = false;
            shown = true;
            if (V.after) V.after(L, r, $);
            if (r.ok) { win(); return; }
            misses += 1;
            $("#en-go").disabled = false;
            log(V.why(L, r), true);
            draw();
          }, ms);
        }, 40);
      }
      function hint() { if (over) return; hinted = true; draw(); log(L.hint); }
      function win() {
        over = true;
        const got = best(), first = save(opts.id, opts.grade, i, got), last = i === levels.length - 1;
        if (first) opts.onXp(10);
        $(".su-board").insertAdjacentHTML("beforeend", `<div class="en-party" aria-hidden="true">${Array.from({ length: 26 }, (_, k) => `<i style="left:${(k * 37) % 100}%;background:${["#ffcf5a", "#ff5a3c", "#3f8cff", "#fff", "#35d85f"][k % 5]};animation-delay:${(k % 7) * 70}ms"></i>`).join("")}</div>`);
        const e = document.createElement("div");
        e.className = "su-win";
        e.setAttribute("role", "dialog");
        e.setAttribute("aria-label", "Үе дууслаа");
        e.innerHTML = `${engBear("yay")}<h2>${got === 3 ? "Жинхэнэ инженер!" : "Боллоо!"}</h2>${starSvg(got)}<p>${misses ? `${misses} удаа алдсан` : "Анхны оролдлогоор"}${first ? ", +10 XP" : ""}</p>${hinted && !misses ? "<p>Санаа аваагүй бол 3 од авна.</p>" : ""}
          <button type="button" class="su-fire" data-w="next">${last ? "Үеүд рүү буцах" : "Дараагийн үе"}</button><button type="button" class="su-hint" data-w="again">Дахин хийх</button>`;
        $(".su-side").replaceChildren(e);
        e.querySelector('[data-w="next"]').addEventListener("click", () => (last ? menu() : play(i + 1)));
        e.querySelector('[data-w="again"]').addEventListener("click", () => play(i));
        e.scrollIntoView({ block: "nearest" });
        e.querySelector('[data-w="next"]').focus({ preventScroll: true });
      }

      // Товчийг дараад барихад тоо үргэлжлэн өөрчлөгдөнө
      const free = () => { clearTimeout(held); clearInterval(held); held = 0; };
      box.querySelectorAll("[data-k]").forEach((b) => {
        const step = () => change(b.dataset.k, Number(b.dataset.d));
        b.addEventListener("click", (e) => { if (e.detail === 0) step(); });
        b.addEventListener("pointerdown", (e) => { if (e.button) return; step(); free(); held = setTimeout(() => { held = setInterval(step, 130); }, 420); });
        ["pointerup", "pointerleave", "pointercancel"].forEach((t) => b.addEventListener(t, free));
        b.addEventListener("contextmenu", (e) => e.preventDefault());
      });
      box.querySelectorAll("[data-mir]").forEach((m) => {
        m.addEventListener("click", () => flip(Number(m.dataset.mir)));
        m.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(Number(m.dataset.mir)); } });
      });
      $("#en-go").addEventListener("click", go);
      $('[data-a="menu"]').addEventListener("click", menu);
      $('[data-a="hint"]').addEventListener("click", hint);
      fresh();
      draw();
      box.scrollIntoView({ block: "nearest" });
      stop = () => { clearTimeout(timer); free(); over = true; stop = () => {}; };
    }

    menu();
    return () => stop();
  }

  window.Eng = { mount, stars, count: (g) => window.EngLevels[g].length };
})();
