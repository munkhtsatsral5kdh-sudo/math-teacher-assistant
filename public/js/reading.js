/* Монгол хэл · Уншаад ойлгоё. Reading.mount(view, { grade, best(id), onDone(result) }) → цэвэрлэгч.
   Асуулт бүрт хоёр оролдлого: эхний удаа алдвал хариу нь байгаа өгүүлбэрийг тодруулна. Дүнд эхний оролдлого л орно. */
(function () {
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const KEYS = "АБВГ";
  let working = false;

  function mix(n) {
    const a = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  function mount(view, opts) {
    const bank = window.ReadBank;
    const $ = (s) => view.querySelector(s);
    const top = () => window.scrollTo(0, 0);

    const card = (t) => {
      const best = opts.best(t.id);
      return `<button type="button" class="rd-pick" data-id="${t.id}"><small>${esc(t.kind)} · ${t.grade}-р анги</small><b>${esc(t.title)}</b><span>${t.questions.length + 1} асуулт${best == null ? "" : ` · Шилдэг дүн ${best}%`}</span><i>${best == null ? "Унших" : "Дахин унших"} →</i></button>`;
    };

    function list() {
      working = false;
      const mine = bank.of(opts.grade);
      const rest = bank.TEXTS.filter((t) => t.grade !== opts.grade);
      view.innerHTML = `<section class="rd-head"><div><h1>Уншаад ойлгоё</h1><p>Эхийг анхааралтай уншаад асуултад хариул. Хариу нь эх дотроо байгаа.</p></div>${window.Art.bear("hi")}</section>
        ${mine.length ? `<div class="rd-list">${mine.map(card).join("")}</div>` : `<p class="rd-soon"><b>${opts.grade}-р ангийн эх удахгүй нэмэгдэнэ.</b> Одоохондоо энэ эхийг уншаарай.</p><div class="rd-list">${rest.map(card).join("")}</div>`}`;
      view.querySelectorAll(".rd-pick").forEach((b) => b.addEventListener("click", () => read(bank.byId(b.dataset.id))));
    }

    const textHtml = (t) => {
      let n = 0;
      return `<article class="rd-text" id="rd-text"><small>${esc(t.kind)}</small>
        ${t.image ? `<button type="button" class="btn btn-sm btn-ghost" id="rd-script">Үндэсний бичгээр үзэх</button><img id="rd-img" src="${esc(t.image)}" alt="Эх, үндэсний бичгээр" hidden>` : ""}
        <div id="rd-body">${t.heading ? `<h2 id="rd-date">${esc(t.heading)}</h2>` : ""}${t.paras.map((p) => `<p>${p.map((s) => `<span data-s="${n++}">${esc(s)}</span>`).join(" ")}</p>`).join("")}</div></article>`;
    };

    function read(t) {
      working = false;
      view.innerHTML = `<button type="button" class="rd-back" id="rd-list">← Бүх эх</button><h1 class="rd-title">${esc(t.title)}</h1>
        <div class="rd-cols" id="rd-cols">${textHtml(t)}<section class="rd-side" id="rd-side"><div class="rd-start">${window.Art.bear("hi")}<div><h2>Эхлээд эхээ бүтнээр нь унш</h2><p>Уншиж дуусаад асуулт руугаа ор. Асуултад хариулж байхдаа эх рүүгээ хэдэн ч удаа буцаж харж болно.</p><button type="button" class="btn btn-grad" id="rd-go">Уншчихлаа, асуулт руу</button></div></div></section></div>`;
      const back = () => { if (working && !window.confirm("Хариулт чинь хадгалагдахгүй. Гарах уу?")) return; list(); top(); };
      $("#rd-list").addEventListener("click", back);
      $("#rd-go").addEventListener("click", () => ask(t, { i: 0, first: [], tries: 0 }));
      if (t.image) $("#rd-script").addEventListener("click", (e) => {
        const on = $("#rd-img").hidden;
        $("#rd-img").hidden = !on;
        $("#rd-body").hidden = on;
        e.currentTarget.textContent = on ? "Кириллээр үзэх" : "Үндэсний бичгээр үзэх";
      });
      top();
    }

    const sentences = (t) => t.paras.flat();
    function mark(ids, date) {
      view.querySelectorAll(".rd-text .hit").forEach((e) => e.classList.remove("hit"));
      ids.forEach((n) => view.querySelector(`[data-s="${n}"]`).classList.add("hit"));
      if (date && $("#rd-date")) $("#rd-date").classList.add("hit");
    }
    const quote = (t, q) => {
      const rows = [...(q.heading ? [t.heading] : []), ...q.ev.map((n) => sentences(t)[n])];
      return `<div class="rd-quote"><b>Эхийн энэ хэсгийг дахин унш:</b>${rows.map((s) => `<p>${esc(s)}</p>`).join("")}</div>`;
    };
    // Утсан дээр эх нь асуултынхаа дээр байдаг тул асуулт руу гүйлгэнэ. Өргөн дэлгэцэд зэрэгцээ харагдана.
    function focusSide() {
      const y = $("#rd-side").getBoundingClientRect().top + window.scrollY - 130;
      window.scrollTo(0, window.matchMedia("(min-width: 1001px)").matches ? 0 : Math.max(0, y));
    }
    function bar(t, i) {
      const n = t.questions.length + 1;
      return `<div class="rd-bar"><span>${i + 1} / ${n}</span><div class="meter"><span style="width:${Math.round((i / n) * 100)}%"></span></div><button type="button" class="btn btn-sm btn-ghost rd-up">Эхээ харах ↑</button></div>`;
    }
    const bindUp = () => $(".rd-up").addEventListener("click", () => { $("#rd-text").scrollIntoView({ block: "start" }); window.scrollBy(0, -130); });

    function ask(t, s) {
      working = true;
      if (s.i >= t.questions.length) { write(t, s); return; }
      const q = t.questions[s.i];
      const order = mix(q.options.length);
      mark([]);
      s.tries = 0;
      $("#rd-side").innerHTML = `${bar(t, s.i)}<h2 class="rd-q">${esc(q.q)}</h2><div class="options">${order.map((o, k) => `<button type="button" class="opt" data-o="${o}"><span class="key">${KEYS[k]}</span><span>${esc(q.options[o])}</span></button>`).join("")}</div><div id="rd-note" aria-live="polite"></div>`;
      bindUp();
      const btns = [...view.querySelectorAll(".opt")];
      const note = $("#rd-note");
      btns.forEach((b) => b.addEventListener("click", () => {
        const right = Number(b.dataset.o) === q.a;
        s.tries += 1;
        if (s.tries === 1) s.first[s.i] = right;
        b.classList.add(right ? "correct" : "wrong");
        b.disabled = true;
        if (!right && s.tries === 1) {
          mark(q.ev, q.heading);
          note.innerHTML = `${quote(t, q)}<p class="rd-say">Уншаад дахин нэг оролдоорой.</p>`;
        } else {
          btns.forEach((x) => { x.disabled = true; if (Number(x.dataset.o) === q.a) x.classList.add("correct"); });
          mark(q.ev, q.heading);
          note.innerHTML = `<div class="rd-why ${right ? "ok" : ""}"><b>${right ? "Зөв!" : "Зөв хариуг ногооноор тэмдэглэлээ."}</b><p>${esc(q.why)}</p></div><button type="button" class="btn btn-grad" id="rd-next">Дараагийн асуулт</button>`;
          $("#rd-next").addEventListener("click", () => { s.i += 1; ask(t, s); });
        }
        note.scrollIntoView({ block: "nearest" });
      }));
      focusSide();
    }

    function write(t, s) {
      const w = t.write;
      mark([]);
      $("#rd-side").innerHTML = `${bar(t, t.questions.length)}<h2 class="rd-q">${esc(w.q)}</h2><textarea class="rd-area" id="rd-area" rows="5" maxlength="600" aria-label="Хариултаа бич" placeholder="Хариултаа энд бич"></textarea><div id="rd-note" aria-live="polite"><button type="button" class="btn btn-grad" id="rd-show">Жишиг хариуг үзэх</button><p class="rd-say" id="rd-min"></p></div>`;
      bindUp();
      $("#rd-show").addEventListener("click", () => {
        const area = $("#rd-area");
        if (area.value.trim().length < 20) { $("#rd-min").textContent = "Эхлээд дор хаяж нэг бүтэн өгүүлбэр бичээрэй."; area.focus(); return; }
        area.readOnly = true;
        mark(w.ev);
        $("#rd-note").innerHTML = `<div class="rd-why ok"><b>Жишиг хариу</b><p>${esc(w.sample)}</p><p>Чиний хариу үгчлэн ижил байх албагүй.</p></div><fieldset class="rd-checks"><legend>Өөрийнхөө хариуг шалга</legend>${w.checks.map((c) => `<label><input type="checkbox"><span>${esc(c)}</span></label>`).join("")}</fieldset><button type="button" class="btn btn-grad" id="rd-end">Дүнгээ харах</button>`;
        $("#rd-end").addEventListener("click", () => finish(t, s));
      });
      focusSide();
    }

    function finish(t, s) {
      working = false;
      const total = t.questions.length;
      const correct = s.first.filter(Boolean).length;
      const by = {};
      t.questions.forEach((q, i) => { const c = (by[q.code] ||= { right: 0, total: 0 }); c.total += 1; if (s.first[i]) c.right += 1; });
      const percent = Math.round((correct / total) * 100);
      const xp = opts.onDone({ id: t.id, correct, total, percent, by }) || 0;
      const rows = Object.entries(by).map(([code, c]) => ({ code, ...c, p: c.right / c.total }));
      const weak = rows.filter((r) => r.p < 0.7).sort((a, b) => a.p - b.p)[0];
      view.innerHTML = `<div class="rd-end">${window.Art.bear(percent >= 60 ? "yay" : "hi")}<h1>Эхний удаад зөв хариулсан: ${correct} / ${total}</h1>${xp ? `<p class="rd-xp">+${xp} XP</p>` : ""}
        <div class="rd-rows">${rows.map((r) => `<div><span><b>${esc(bank.CRIT[r.code])}</b><small>${esc(r.code)}</small></span><div class="meter"><span style="width:${Math.round(r.p * 100)}%"></span></div><b>${r.right} / ${r.total}</b></div>`).join("")}</div>
        <p>${weak ? `Дараа уншихдаа <b>${esc(bank.CRIT[weak.code].toLowerCase())}</b> дээр илүү анхаараарай.` : "Эхийг сайн ойлгожээ."}</p>
        <div class="actions" style="justify-content:center"><button type="button" class="btn btn-grad" id="rd-again">Дахин унших</button><button type="button" class="btn btn-ghost" id="rd-all">Бүх эх</button></div></div>`;
      $("#rd-again").addEventListener("click", () => read(t));
      $("#rd-all").addEventListener("click", () => { list(); top(); });
      top();
    }

    list();
    return () => { working = false; };
  }

  window.Reading = { mount, busy: () => working };
})();
