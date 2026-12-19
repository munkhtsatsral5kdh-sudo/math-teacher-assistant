/* Ангийн тулаан: ухаалаг самбар дээрх багшийн дэлгэц. Өрөөг сервер (/api/battle, host) хөтөлнө. */
(function () {
  const S = window.Store;
  const Q = window.Quiz;
  const esc = S.escapeHtml;
  const KEY = "mta_host"; // хуудас дахин ачаалбал нээлттэй тулаан үргэлжилнэ
  const call = (body) => window.Sync.call("/api/battle", { host: true, ...body });
  const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) => n.toString(16).padStart(2, "0")).join("");
  const bankOf = (subject) => (subject === "phys" ? window.PhysBank : window.MathBank);
  const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch { return null; } };
  const keep = (v) => { try { if (v) sessionStorage.setItem(KEY, JSON.stringify(v)); else sessionStorage.removeItem(KEY); } catch { /* ignore */ } };
  const last = { target: "", subject: "math", topicKey: "", count: 10 };

  function mount(box) {
    let dead = false;
    let room = null; // { code, key, setup, v, skew }
    let offline = false;
    let phase = "";
    let timers = new Set();
    const later = (f, ms) => { const t = setTimeout(() => { timers.delete(t); if (!dead) f(); }, ms); timers.add(t); };
    const stopTimers = () => { timers.forEach(clearTimeout); timers = new Set(); };
    const $ = (id) => box.querySelector(`#${id}`);
    const clock = () => Date.now() + (room ? room.skew : 0);

    /* ---- Тохиргоо ---- */
    function setup(message = "") {
      stopTimers();
      phase = "setup";
      room = null;
      keep(null);
      const classes = S.load().classes;
      const targets = [...classes.map((c) => [`c:${c.id}`, c.name, c.grade]), ...[6, 7, 8, 9].map((g) => [`g:${g}`, `${g}-р анги (зочин сурагчид)`, g])];
      if (!targets.some(([v]) => v === last.target)) last.target = targets[0][0];
      const gradeOf = () => Number(targets.find(([v]) => v === last.target)[2]);
      const topics = () => Q.topicOptions(gradeOf(), last.topicKey, true, bankOf(last.subject));
      box.innerHTML = `<div class="card" style="max-width:760px"><div class="card-head">⚔️ Ангиараа тулалдах</div><div class="card-body">
        <p style="margin-top:0">Самбар дээр код гарна. Сурагчид таблетаараа <b>Battle</b> хэсэгт ороод кодыг бичиж нэгдэнэ. Бүгд ижил асуултад, өөр өөр дарааллаар хариулна.</p>
        <form id="b-form" class="form" novalidate>
          <div class="form-row"><label class="field">Анги<select name="target">${targets.map(([v, t]) => `<option value="${esc(v)}" ${v === last.target ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label>
          <label class="field">Хичээл<select name="subject"><option value="math">Математик</option><option value="phys" ${last.subject === "phys" ? "selected" : ""}>Физик</option></select></label></div>
          <div class="form-row"><label class="field">Сэдэв<select name="topicKey">${topics()}</select></label>
          <label class="field">Асуултын тоо<select name="count">${[5, 10, 15].map((n) => `<option ${n === last.count ? "selected" : ""}>${n}</option>`).join("")}</select></label></div>
          <button class="btn btn-grad" type="submit">Код гаргах</button><p class="error" id="b-err" role="alert">${esc(message)}</p>
        </form></div></div>`;
      const form = $("b-form");
      form.addEventListener("change", (e) => {
        const { name, value } = e.target;
        last[name] = name === "count" ? Number(value) : value;
        if (name === "target" || name === "subject") { last.topicKey = ""; form.elements.topicKey.innerHTML = topics(); }
      });
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        create({ classId: last.target.startsWith("c:") ? last.target.slice(2) : null, grade: gradeOf(), subject: last.subject, topicKey: last.topicKey || null, count: last.count });
      });
    }
    let working = false;
    async function create(set, from) {
      if (working) return;
      working = true;
      const err = $("b-err");
      if (err) err.textContent = "Нээж байна…";
      const questions = bankOf(set.subject).buildQuestions({ grade: set.grade, topicKey: set.topicKey, count: set.count }).map(({ text, options, answer, level, topicKey, solution }) => ({ text, options, answer, level, topicKey, solution }));
      const key = newKey();
      const r = await call({ do: "create", key, classId: set.classId, grade: set.grade, subject: set.subject, topicKey: set.topicKey, questions, ...(from ? { from: from.code, fromKey: from.key } : {}) });
      working = false;
      if (dead) return;
      if (!r.ok) {
        const text = r.status === 401 ? "Дахин нэвтэрнэ үү." : r.status === 0 ? "Интернэт алга. Дахин оролдоорой." : "Нээж чадсангүй. Дахин оролдоорой.";
        if ($("b-err")) $("b-err").textContent = text; else S.toast(text, "error");
        return;
      }
      begin({ code: r.body.code, key, setup: set }, r.body);
    }
    function begin(r, v) {
      stopTimers();
      room = { ...r, v, questions: v.questions, skew: v.now - Date.now() };
      keep(r);
      phase = "";
      draw();
      later(poll, 1500);
    }

    /* ---- Сервертэй тулгах ---- */
    async function poll() {
      const mine = room;
      const r = await call({ do: "get", code: mine.code, key: mine.key });
      if (dead || room !== mine) return;
      take(r);
      if (room && !room.v.end) later(poll, offline ? 3000 : 1500);
    }
    function take(r) {
      if (r.status === 404) { setup("Тулаан олдсонгүй."); return; }
      offline = !r.ok;
      if (r.ok) { room.v = r.body; room.skew = r.body.now - Date.now(); }
      draw();
    }
    async function act(what, button) {
      const mine = room;
      button.disabled = true;
      const r = await call({ do: what, code: mine.code, key: mine.key });
      if (dead || room !== mine) return;
      button.disabled = false;
      if (what === "cancel" && r.ok) { setup(); return; }
      if (!r.ok) S.toast("Интернэт тасарлаа. Дахин дарна уу.", "error");
      take(r);
    }

    /* ---- Дэлгэц ---- */
    const frame = (main, foot) => {
      const full = document.fullscreenElement;
      box.innerHTML = `<section class="bd" id="bd"><header class="bd-top"><b>⚔️ ${esc(room.v.title || "Ангийн тулаан")}</b><span id="bd-net"></span><button type="button" class="bd-btn ghost" id="bd-full">⛶ Дэлгэц дүүрэн</button></header><div class="bd-main">${main}</div><footer class="bd-foot">${foot}</footer></section>`;
      // Самбар дүүрэн үед box өөрөө дүүрэн байдаг тул агуулга солигдоход гарахгүй
      $("bd-full").addEventListener("click", () => { if (document.fullscreenElement) document.exitFullscreen(); else if (box.requestFullscreen) box.requestFullscreen().catch(() => {}); });
      if (full) $("bd-full").textContent = "⛶ Буцаах";
    };
    const codeBox = () => `<div class="bd-code">${room.code}</div>`;
    function draw() {
      const v = room.v;
      const want = v.end ? "end" : v.status === "open" ? "lobby" : clock() < v.at ? "count" : "live";
      if (want !== phase) { phase = want; ({ end, lobby, count, live })[want](); }
      if (phase === "lobby") lobbyUpdate();
      if (phase === "live") liveUpdate();
      const net = $("bd-net");
      if (net) net.textContent = offline ? "📡 Интернэт тасарлаа, дахин холбогдож байна…" : "";
    }
    function lobby() {
      frame(`<div class="bd-join"><div><p>Таблетаараа <b>Battle</b> хэсэгт ороод энэ кодыг бич:</p>${codeBox()}<p class="bd-site">${esc(location.host)}</p></div>
        <div><h2 id="bd-n"></h2><div class="bd-names" id="bd-names"></div></div></div>`,
        '<button type="button" class="bd-btn" id="bd-start">Эхлүүлэх</button><button type="button" class="bd-btn ghost" id="bd-cancel">Болих</button>');
      $("bd-start").addEventListener("click", (e) => act("start", e.currentTarget));
      $("bd-cancel").addEventListener("click", (e) => act("cancel", e.currentTarget));
    }
    function lobbyUpdate() {
      const names = room.v.players.map((p) => p.name).sort((a, b) => a.localeCompare(b, "mn"));
      $("bd-n").textContent = names.length ? `${names.length} сурагч нэгдлээ` : "Сурагчдыг хүлээж байна…";
      $("bd-names").classList.toggle("many", names.length > 14);
      $("bd-names").innerHTML = names.map((n) => `<span>${esc(n)}</span>`).join("");
      $("bd-start").disabled = !names.length;
    }
    function count() {
      frame('<div class="bd-count" id="bd-count"></div>', "");
      const tick = () => {
        if (phase !== "count") return;
        const left = Math.ceil((room.v.at - clock()) / 1000);
        if (left <= 0) { draw(); return; }
        $("bd-count").textContent = left;
        later(tick, 150);
      };
      tick();
    }
    const topRows = (list) => list.map((p) => `<li><i>${p.rank}</i><span>${esc(p.name)}</span><em><u style="width:${(p.n / room.v.total) * 100}%"></u></em><b>${p.score}</b></li>`).join("");
    function live() {
      frame(`<div class="bd-live"><ol class="bd-list" id="bd-list"></ol><aside><div class="bd-big" id="bd-done"></div><p>сурагч дууссан</p><div class="bd-big" id="bd-left"></div><p>үлдсэн хугацаа</p><p class="bd-late">Хоцорсон бол: <b>${room.code}</b></p></aside></div>`,
        '<button type="button" class="bd-btn ghost" id="bd-stop">Одоо дуусгах</button>');
      $("bd-stop").addEventListener("click", (e) => { if (confirm("Тулааныг одоо дуусгах уу?")) act("stop", e.currentTarget); });
      const tick = () => {
        if (phase !== "live") return;
        const s = Math.max(0, Math.ceil((room.v.until - clock()) / 1000));
        $("bd-left").textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
        later(tick, 250);
      };
      tick();
    }
    function liveUpdate() {
      const p = room.v.players;
      $("bd-list").innerHTML = topRows(p.slice(0, 10));
      $("bd-done").textContent = `${p.filter((x) => x.done).length} / ${p.length}`;
    }
    function end() {
      const v = room.v;
      const p = v.players;
      const top = p.filter((x) => x.rank <= 3 && x.score > 0).slice(0, 5);
      const hard = v.stats.map((s, i) => ({ ...s, q: room.questions[i] })).filter((s) => s.n && s.right < s.n).sort((a, b) => a.right / a.n - b.right / b.n).slice(0, 3);
      const all = v.stats.reduce((a, s) => [a[0] + s.right, a[1] + s.n], [0, 0]);
      frame(`<div class="bd-end"><div><h2>🏆 Шилдгүүд</h2>${top.length ? `<ol class="bd-podium">${top.map((x) => `<li class="r${x.rank}"><i>${["🥇", "🥈", "🥉"][x.rank - 1]}</i><span>${esc(x.name)}</span><b>${x.score}</b></li>`).join("")}</ol>` : "<p>Оноо авсан сурагч алга.</p>"}
          <p>${p.length} сурагч оролцлоо. ${all[1] ? `Нийт хариултын <b>${Math.round((all[0] / all[1]) * 100)}%</b> нь зөв.` : ""}</p></div>
        <div><h2>Хамт бодъё: хамгийн их алдсан</h2>${hard.length ? hard.map((h) => `<details class="bd-q"><summary><span>${esc(h.q.text)}</span><b>${h.right} / ${h.n} зөв</b></summary><p>Зөв хариу: <b>${esc(h.q.options[h.q.answer])}</b></p>${h.q.solution ? `<p>${esc(h.q.solution)}</p>` : ""}</details>`).join("") + '<p class="bd-tip">Асуулт дээр дарахад хариу нь гарна.</p>' : "<p>Алдсан асуулт алга.</p>"}</div></div>`,
        '<button type="button" class="bd-btn" id="bd-again">Дахин, шинэ асуултаар</button><button type="button" class="bd-btn ghost" id="bd-new">Тохиргоо солих</button>');
      if (window.MathFmt) window.MathFmt.format(box);
      $("bd-again").addEventListener("click", () => create(room.setup, room));
      $("bd-new").addEventListener("click", () => setup());
    }

    const saved = read();
    if (!saved) setup();
    else {
      box.innerHTML = '<p class="hint">Тулааныг сэргээж байна…</p>';
      call({ do: "get", code: saved.code, key: saved.key, full: true }).then((r) => {
        if (dead) return;
        if (r.ok && r.body.status !== "gone") begin(saved, r.body); else setup(r.status === 0 ? "Интернэт алга." : "");
      });
    }
    return () => { dead = true; stopTimers(); };
  }

  window.Board = { mount };
})();
