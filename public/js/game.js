/* «Мазаалайн аян»: тоо цуглуулж гэрийн хаалга нээдэг тоглоом. Дүрэм нь gamecore.js, үе нь gamelevels.js. */
(function () {
  const G = window.GameCore;
  const KEY = "mta_game"; // { сурагчийн id: { анги: { үе: од } } }
  const ABOUT = {
    6: "бүхэл ба сөрөг тоо, квадрат зэрэг, язгуур",
    7: "сөрөг тооны үйлдэл, куб зэрэг, куб язгуур",
    8: "бутархайгаар үржүүлэх, зэрэг, язгуур, процентийн өөрчлөлт",
    9: "дараалсан процентийн өөрчлөлт, бутархай, зэрэг, язгуур",
  };
  const COLOR = (op) => ({ "+": "g", "-": "r", "*": "p", f: "p", "/": "b", "%": "y" }[op[0]] || "o");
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
  const starRow = (n) => `<span class="gm-stars" aria-label="${n} од">${[1, 2, 3].map((k) => `<i class="${k <= n ? "on" : ""}">★</i>`).join("")}</span>`;

  /* opts: { id, grade, onXp(n) }. Буцаах функц нь цэвэрлэнэ. */
  function mount(box, opts) {
    const levels = window.GameLevels[opts.grade];
    let stop = () => {};

    function menu() {
      stop();
      const got = stars(opts.id, opts.grade);
      const top = Math.max(-1, ...Object.keys(got).map(Number));
      const sum = Object.values(got).reduce((a, b) => a + b, 0);
      box.innerHTML = `<section class="gm-head"><div class="gm-face">${window.Art.bear("hi")}</div><div><h1>Мазаалайн аян</h1>
          <p>Замдаа тоо цуглуулж, гэрийн хаалган дээрх тоог яг гарга.</p><p class="gm-about"><b>${opts.grade}-р анги:</b> ${ABOUT[opts.grade]}</p></div>
          <div class="gm-sum">★ ${sum} / ${levels.length * 3}</div></section>
        <div class="gm-levels">${levels.map((_, i) => {
          const open = i <= top + 2;
          return `<button type="button" data-lv="${i}" ${open ? "" : "disabled"} class="${got[i] ? "done" : ""}"><b>${open ? i + 1 : "🔒"}</b>${open ? starRow(got[i] || 0) : "<small>Түгжээтэй</small>"}</button>`;
        }).join("")}</div>`;
      box.querySelectorAll("[data-lv]").forEach((b) => b.addEventListener("click", () => play(Number(b.dataset.lv))));
    }

    function play(i) {
      stop();
      const level = levels[i];
      const b = G.board(level);
      let s = G.begin(b, level);
      let past = [];
      let count = 0;
      let face = b.goal[0] >= b.start[0] ? 1 : -1;
      let anim = false;
      let over = false;
      let dead = false;
      let hinted = false;
      const timers = new Set();
      const wait = (ms) => new Promise((res) => { const t = setTimeout(() => { timers.delete(t); res(); }, ms); timers.add(t); });
      const pct = (n, of) => `${(n / of) * 100}%`;

      const ground = [];
      for (let y = 0; y < b.h; y += 1) for (let x = 0; x < b.w; x += 1) {
        if (b.rows[y][x] !== "#") continue;
        const top = y > 0 && b.rows[y - 1][x] !== "#";
        ground.push(`<rect x="${x * 100 - 0.5}" y="${y * 100}" width="101" height="101" fill="${(x + y) % 2 ? "#a4623c" : "#9c5b37"}"/>${top ? `<path d="M${x * 100 - 1} ${y * 100}h102v20q-25 16-51 2t-51 4Z" fill="#e9b872"/>` : `<circle cx="${x * 100 + 22 + ((x * 37 + y * 53) % 50)}" cy="${y * 100 + 34 + ((x * 29 + y * 17) % 40)}" r="7" fill="#85482b"/>`}`);
      }
      const holes = [...b.rows[b.h - 1]].map((c, x) => (c === "#" ? "" : `<rect x="${x * 100}" y="${(b.h - 1) * 100}" width="100" height="100" fill="#4a2417"/><path d="M${x * 100} ${(b.h - 1) * 100}h100l-14 100h-72Z" fill="#2c130c"/>`)).join("");
      const at = (x, y) => `left:${pct(x, b.w)};top:${pct(y, b.h)}`;

      box.innerHTML = `<div class="gm-bar"><button type="button" class="btn btn-ghost btn-sm" data-a="menu">← Үеүд</button><b>${i + 1}-р үе</b><span class="gm-count" id="gm-count">0 нүүдэл</span></div>
        <div class="gm-task"><span>Чамд <b id="gm-now">${G.num(s.v)}</b></span><span class="gm-arrow">→</span><span>Хэрэгтэй <b class="goal">${G.num(level.goal)}</b></span></div>
        <div class="gm-board" id="gm-board" style="aspect-ratio:${b.w}/${b.h}">
          <svg viewBox="0 0 ${b.w * 100} ${b.h * 100}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="gm-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f8fc4"/><stop offset="1" stop-color="#ffe2ae"/></linearGradient></defs>
            <rect width="100%" height="100%" fill="url(#gm-sky)"/><path d="M0 ${b.h * 55}Q180 ${b.h * 40} 380 ${b.h * 56}T760 ${b.h * 50}T1000 ${b.h * 54}V${b.h * 100}H0Z" fill="#e2a874" opacity=".6"/>${holes}${ground.join("")}</svg>
          <div class="gm-ger${b.goal[0] === 0 ? " at-l" : b.goal[0] === b.w - 1 ? " at-r" : ""}" style="${at(b.goal[0], b.goal[1])}">${window.Art.ger()}<b>${G.num(level.goal)}</b></div>
          ${b.items.map((t) => `<div class="gm-item ${COLOR(t.op)}" data-i="${t.i}" style="${at(t.x, t.y)}"><b>${G.label(t.op)}</b></div>`).join("")}
          <div class="gm-bear" id="gm-bear" style="${at(s.x, s.y)}"><span id="gm-val">${G.num(s.v)}</span>${window.Art.bear("hi")}</div>
        </div>
        <div class="gm-log" id="gm-log" aria-live="polite">${i === 0 ? "Тоо дээгүүр <b>алхвал</b> авна, <b>үсэрвэл</b> алгасна. Аль тоог авах, ямар дарааллаар авахаа бод." : "Аль тоог авах, алийг нь алгасах вэ?"}</div>
        <div class="gm-pad"><button type="button" data-m="-1,1" aria-label="Зүүн тийш үсрэх"><svg viewBox="0 0 48 30"><path d="M42 26Q24-10 8 20M8 8V21H21"/></svg><small>Үсрэх</small></button><button type="button" data-m="-1,0" aria-label="Зүүн тийш алхах"><svg viewBox="0 0 48 30"><path d="M42 15H8M19 4L8 15L19 26"/></svg><small>Алхах</small></button><button type="button" data-m="1,0" aria-label="Баруун тийш алхах"><svg viewBox="0 0 48 30"><path d="M6 15H40M29 4L40 15L29 26"/></svg><small>Алхах</small></button><button type="button" data-m="1,1" aria-label="Баруун тийш үсрэх"><svg viewBox="0 0 48 30"><path d="M6 26Q24-10 40 20M40 8V21H27"/></svg><small>Үсрэх</small></button></div>
        <div class="gm-tools"><button type="button" class="btn btn-ghost btn-sm" data-a="undo">↩ Буцаах</button><button type="button" class="btn btn-ghost btn-sm" data-a="reset">⟲ Эхнээс</button><button type="button" class="btn btn-ghost btn-sm" data-a="hint">💡 Санаа</button></div>
        <p class="hint gm-keys">Гараар: ← → алхах, ↑ харж буй зүг рүүгээ үсрэх, Z буцаах.</p>`;
      const $ = (q) => box.querySelector(q);
      const bear = $("#gm-bear");
      const boardEl = $("#gm-board");
      const log = (t, bad) => { const l = $("#gm-log"); l.innerHTML = t; l.classList.toggle("bad", Boolean(bad)); };
      const size = () => boardEl.style.setProperty("--c", `${boardEl.clientWidth / b.w}px`);
      size();
      window.addEventListener("resize", size);

      function place(x, y) { bear.style.left = pct(x, b.w); bear.style.top = pct(y, b.h); }
      function value(v) { $("#gm-val").textContent = $("#gm-now").textContent = G.num(v); }
      function draw() {
        place(s.x, s.y);
        value(s.v);
        b.items.forEach((t) => $(`[data-i="${t.i}"]`).classList.toggle("gone", Boolean(s.mask & (1 << t.i))));
        $("#gm-count").textContent = `${count} нүүдэл`;
      }

      async function go(dir, jump) {
        if (anim || over) return;
        face = dir;
        bear.classList.remove("shake");
        const r = G.move(b, s, dir, jump);
        if (r.err) { void bear.offsetWidth; bear.classList.add("shake"); log(r.err, true); return; }
        past.push({ s, count });
        count += 1;
        anim = true;
        for (let k = 0; k < r.path.length; k += 1) {
          place(...r.path[k]);
          await wait(115);
          if (dead) return;
          const g = r.got.find((q) => q.at === k);
          if (g) { $(`[data-i="${g.i}"]`).classList.add("gone"); value(g.v); }
        }
        s = r.state;
        anim = false;
        draw();
        if (r.got.length) log(r.got.map((g) => `<b>${g.text}</b>`).join(", "));
        if (G.won(b, level, s)) { win(); return; }
        if (s.x === b.goal[0] && s.y === b.goal[1]) log(`Хаалга <b>${G.num(level.goal)}</b>-ийг хүлээж байна. Чамд <b>${G.num(s.v)}</b> байна.`, true);
      }

      function undo() { if (anim || over || !past.length) return; ({ s, count } = past.pop()); draw(); log("Нэг алхам буцлаа."); }
      function reset() { if (anim || over) return; s = G.begin(b, level); past = []; count = 0; draw(); log("Эхнээс нь эхэллээ."); }
      function hint() {
        if (anim || over) return;
        const way = G.solve(b, level, s);
        if (!way) { log("Эндээс хаалганы тоог гаргах боломжгүй болжээ. <b>Буцаах</b> эсвэл <b>Эхнээс</b> дарж өөр дараалал туршаарай.", true); return; }
        hinted = true;
        const [d, j] = way[0];
        log(`Дараагийн нүүдэл: <b>${d > 0 ? "баруун" : "зүүн"} тийш ${j ? "үсэр" : "алх"}</b>. Нийт ${way.length} нүүдэл үлдсэн.`);
      }

      function win() {
        over = true;
        const n = hinted ? 1 : count <= level.best + 2 ? 3 : count <= level.best * 2 ? 2 : 1;
        const first = save(opts.id, opts.grade, i, n);
        if (first) opts.onXp(10);
        bear.querySelector("svg").outerHTML = window.Art.bear("yay");
        log("<b>Хаалга нээгдлээ!</b>");
        const last = i === levels.length - 1;
        const d = document.createElement("div");
        d.className = "gm-win";
        d.innerHTML = `<div role="dialog" aria-label="Үе дууслаа"><h2>${n === 3 ? "Мундаг!" : "Хаалга нээгдлээ!"}</h2>${starRow(n)}<p>${count} нүүдэл${n < 3 ? `. Хамгийн цөөн нь ${level.best}` : ""}${first ? " · +10 XP" : ""}</p>${hinted ? "<p>Санаа ашиглаагүй бол илүү од авна.</p>" : ""}
          <button type="button" class="btn btn-grad" data-w="next">${last ? "Үеүд рүү буцах" : "Дараагийн үе →"}</button><button type="button" class="btn btn-ghost" data-w="again">Дахин тоглох</button></div>`;
        boardEl.append(d);
        d.querySelector('[data-w="next"]').addEventListener("click", () => (last ? menu() : play(i + 1)));
        d.querySelector('[data-w="again"]').addEventListener("click", () => play(i));
        d.querySelector('[data-w="next"]').focus({ preventScroll: true });
      }

      box.querySelectorAll("[data-m]").forEach((e) => e.addEventListener("click", () => { const [d, j] = e.dataset.m.split(",").map(Number); go(d, Boolean(j)); }));
      const acts = { menu, undo, reset, hint };
      box.querySelectorAll("[data-a]").forEach((e) => e.addEventListener("click", () => acts[e.dataset.a]()));
      const keys = (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey || /^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
        const f = { ArrowLeft: () => go(-1, false), ArrowRight: () => go(1, false), ArrowUp: () => go(face, true), z: undo, Z: undo }[e.key];
        if (f) { e.preventDefault(); f(); }
      };
      document.addEventListener("keydown", keys);
      stop = () => { dead = true; timers.forEach(clearTimeout); document.removeEventListener("keydown", keys); window.removeEventListener("resize", size); stop = () => {}; };
    }

    menu();
    return () => stop();
  }

  window.Game = { mount, stars, count: (g) => window.GameLevels[g].length };
})();
