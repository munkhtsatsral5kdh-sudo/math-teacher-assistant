/* Найзтайгаа тулалдах. Өрөө, оноог сервер (/api/battle) хөтөлнө. Асуулт эхлэхэд бүгд ирсэн байдаг тул
   интернэт түр тасарсан ч тулаан үргэлжилж, хариулт нь дараа илгээгдэнэ. */
(function () {
  const { limitOf, points, MAX } = window.MBABattle;
  const esc = window.Store.escapeHtml;
  const KEY = "mta_duel"; // энэ цонхны нээлттэй тулаан: хуудас дахин ачаалбал үргэлжилнэ
  const ERR = { battle: "Ийм кодтой тулаан олдсонгүй. Кодоо шалгаарай.", full: "Энэ тулаан дүүрсэн байна.", over: "Энэ тулаан дууссан байна.", locked: "Олон удаа оролдлоо. 10 минутын дараа дахин оролдоорой.", login: "Дахин нэвтэрнэ үү." };
  const errText = (r) => (r.status === 0 ? "Интернэт алга. Найзтайгаа тулалдахад интернэт хэрэгтэй." : ERR[r.body.error] || "Холбогдож чадсангүй. Дахин оролдоорой.");
  const call = (body) => window.Sync.call("/api/battle", body);
  const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) => n.toString(16).padStart(2, "0")).join("");
  const remember = (v) => { try { if (v) sessionStorage.setItem(KEY, JSON.stringify(v)); else sessionStorage.removeItem(KEY); } catch { /* ignore */ } };

  async function open(body, owner) {
    const key = newKey();
    const r = await call({ ...body, key });
    if (!r.ok) return { error: errText(r) };
    remember({ code: r.body.code, key, owner, pid: r.body.pid });
    return { room: { ...r.body, key, owner, skew: r.body.now - Date.now() } };
  }
  // Хуудас дахин ачаалсны дараа үргэлжлүүлэх тулаан
  async function resume(owner) {
    let v = null;
    try { v = JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch { /* ignore */ }
    if (!v) return null;
    if (v.owner !== owner) { remember(null); return null; }
    const r = await call({ do: "get", code: v.code, key: v.key, pid: v.pid, full: true });
    if (!r.ok) { if (r.status === 404) remember(null); return null; }
    if (r.body.status === "gone") { remember(null); return null; }
    return { ...r.body, key: v.key, owner, skew: r.body.now - Date.now() };
  }

  // Асуултуудыг өөрийн хурдаар нэг нэгээр нь асууна. Хоёр хүний ба бүх ангийн тулаан хоёулаа ашиглана.
  function asker({ box, qs, answers, later, live, frame, foot, after, onDone }) {
    let round = null;
    return function ask() {
      if (!live()) return;
      const i = answers.length;
      if (i >= qs.length) { onDone(); return; }
      const q = qs[i];
      const limit = limitOf(q);
      const me = { from: Date.now() };
      round = me;
      const show = (pick, reveal) => {
        box.innerHTML = `${frame(`<div class="item-sub">${i + 1} / ${qs.length}</div><div class="timer" id="d-timer">${reveal ? "" : limit}</div>`)}
          ${window.Quiz.questionCard(q, i, { picked: pick, reveal, total: qs.length, clickable: !reveal })}${foot}`;
        after();
      };
      const done = (pick) => {
        if (round !== me || !live()) return;
        round = null;
        answers.push([pick, Math.min(limit * 1000, Date.now() - me.from)]);
        show(pick, true);
        later(ask, pick === q.answer ? 1000 : 2200);
      };
      show(null, false);
      box.querySelectorAll(".opt").forEach((b) => b.addEventListener("click", () => done(Number(b.dataset.opt))));
      const tick = () => {
        if (round !== me || !live()) return;
        const left = limit - (Date.now() - me.from) / 1000;
        if (left <= 0) { done(null); return; }
        const el = box.querySelector("#d-timer");
        el.textContent = Math.ceil(left);
        el.classList.toggle("low", left < 4);
        later(tick, 200);
      };
      tick();
    };
  }

  /* opts: { room, name, initials, inClass, onEnd(дүн) → XP, onExit(), onRoom(room), make(v) → шинэ асуултууд } */
  const mount = (box, opts) => (opts.room.kind === "class" ? mountClass : mountDuel)(box, opts);
  function mountDuel(box, opts) {
    const room = opts.room;
    const qs = room.questions;
    let v = room;
    let dead = false;
    let ended = false;
    let offline = 0;
    const answers = [...(room.me.answers || [])];
    let sent = answers.length;
    const timers = new Set();
    const later = (f, ms) => { const t = setTimeout(() => { timers.delete(t); if (!dead) f(); }, ms); timers.add(t); };
    const $ = (id) => box.querySelector(`#${id}`);
    const clock = () => Date.now() + room.skew;
    const myScore = () => answers.reduce((n, [p, ms], i) => n + points(qs[i], p, ms), 0);
    const foeName = () => esc(v.foe ? v.foe.name : "");

    async function poll() {
      const n = answers.length;
      const r = await call(n > sent ? { do: "answer", code: room.code, key: room.key, answers } : { do: "get", code: room.code, key: room.key });
      if (dead) return;
      if (r.ok) {
        offline = 0;
        sent = Math.max(sent, n);
        const was = v.status;
        v = r.body;
        room.skew = v.now - Date.now();
        if (ended) rematchNote();
        else if (v.status === "gone") { gone("Тулаан хаагдлаа."); return; }
        else if (v.end) finish();
        else if (was === "open" && v.status === "live") countdown();
        else side();
      } else if (r.status === 404) {
        if (!ended) gone("Тулаан олдсонгүй.");
        return;
      } else { offline += 1; side(); }
      if (ended && clock() - v.end > 90000) return; // дахин тулалдах саналыг 1.5 минут хүлээнэ
      later(poll, offline ? 3000 : answers.length > sent ? 300 : 1500);
    }

    function exit(leave) {
      if (leave) call({ do: "leave", code: room.code, key: room.key });
      remember(null);
      stop();
      opts.onExit();
    }
    function gone(text) {
      stop();
      remember(null);
      box.innerHTML = `<div class="card"><div class="card-body duel-mid">${window.Art.bear("think")}<h2>${text}</h2><button type="button" class="btn btn-grad" id="d-back">Буцах</button></div></div>`;
      $("d-back").addEventListener("click", () => exit(false));
    }

    function waiting() {
      box.innerHTML = `<div class="card"><div class="card-body duel-mid">
        <h2>Найздаа энэ кодыг хэлээрэй</h2><div class="duel-code" data-nomath>${room.code}</div>
        <p>Найз чинь <b>Battle</b> хэсэгт ороод энэ кодыг бичнэ.${opts.inClass ? " Ангийнхан чинь чамайг жагсаалтаас шууд харна." : ""}</p>
        <p class="hint" id="d-net">⏳ Өрсөлдөгчөө хүлээж байна…</p><button type="button" class="btn btn-ghost" id="d-back">Болих</button></div></div>`;
      $("d-back").addEventListener("click", () => exit(true));
    }

    function countdown() {
      box.innerHTML = `<div class="card"><div class="card-body duel-mid"><h2>${esc(opts.name)} <span class="vs">VS</span> ${foeName()}</h2><div class="duel-code" id="d-count"></div>
        <p>${qs.length} асуулт. Зөв, хурдан хариулсан нь их оноо авна.</p></div></div>`;
      const tick = () => {
        if (ended) return;
        const left = Math.ceil((v.at - clock()) / 1000);
        if (left <= 0) { ask(); return; }
        $("d-count").textContent = Math.min(5, left);
        later(tick, 150);
      };
      tick();
    }

    function side() {
      const net = $("d-net");
      if (net) net.textContent = offline ? "📡 Интернэт тасарлаа. Дахин холбогдож байна…" : "⏳ Өрсөлдөгчөө хүлээж байна…";
      if (!$("d-foe") || !v.foe) return;
      $("d-foe").textContent = v.foe.score;
      $("d-foebar").style.width = `${(v.foe.score / (qs.length * MAX)) * 100}%`;
      $("d-foen").textContent = offline ? "📡 Холболт тасарлаа" : v.foe.n >= qs.length ? "Дууслаа" : `${v.foe.n} / ${qs.length} хариулсан`;
    }
    const arena = (mid) => `<div class="card mb"><div class="card-body arena">
        <div class="fighter"><div class="avatar purple">${esc(opts.initials)}</div><div class="item-title">${esc(opts.name)}</div><div class="fighter-score">${myScore()}</div><div class="hp"><span style="width:${(myScore() / (qs.length * MAX)) * 100}%"></span></div><div class="item-sub">${answers.length} / ${qs.length} хариулсан</div></div>
        <div style="text-align:center"><div class="vs">VS</div>${mid}</div>
        <div class="fighter"><div class="avatar foe">${esc(window.Store.initials(v.foe.name))}</div><div class="item-title">${foeName()}</div><div class="fighter-score" id="d-foe">0</div><div class="hp"><span id="d-foebar" style="width:0"></span></div><div class="item-sub" id="d-foen"></div></div>
      </div></div>`;
    const quitBtn = '<div class="actions no-print" style="justify-content:center;margin-top:14px"><button type="button" class="btn btn-ghost btn-sm" id="d-quit">Тулаанаас гарах</button></div>';
    const bindQuit = () => $("d-quit").addEventListener("click", () => { if (confirm("Тулаанаас гарах уу? Гарвал өрсөлдөгч чинь ялна.")) exit(true); });

    const ask = asker({ box, qs, answers, later, live: () => !ended, frame: arena, foot: quitBtn, after: () => { bindQuit(); side(); }, onDone: allDone });
    function allDone() {
      box.innerHTML = `${arena("")}<div class="card"><div class="card-body duel-mid">${window.Art.bear("hi")}<h2>Чи дууслаа!</h2><p>${foeName()} дуусахыг хүлээж байна…</p></div></div>${quitBtn}`;
      bindQuit();
      side();
    }

    function finish() {
      ended = true;
      remember(null);
      const { me, foe } = v;
      const out = foe.left || foe.lost;
      const meOut = me.left || me.lost;
      const win = !meOut && (out || me.score > foe.score);
      const draw = !meOut && !out && me.score === foe.score;
      const xp = me.n > 0 ? opts.onEnd({ win, right: me.right, total: qs.length, score: me.score, foeScore: foe.score, subject: v.subject, grade: v.grade, topicKey: v.topicKey }) : 0;
      const head = win ? ["yay", "Ялалт!"] : draw ? ["yay", "Тэнцлээ!"] : ["think", "Энэ удаа ялагдлаа"];
      const why = foe.left ? `${foeName()} тулаанаас гарлаа. ` : foe.lost ? `${foeName()}: холболт нь тасарсан бололтой. ` : me.lost ? "Интернэт тасарснаас хариулт чинь цагтаа очсонгүй. " : "";
      box.innerHTML = `<div class="card mb"><div class="card-body duel-mid">${window.Art.bear(head[0])}<h2>${head[1]}</h2>
          <div class="duel-score"><span>${esc(opts.name)} <b>${me.score}</b></span><i>:</i><span><b>${foe.score}</b> ${foeName()}</span></div>
          ${why ? `<p>${why}</p>` : ""}<p>Зөв хариулт: ${me.right} : ${foe.right}${xp ? ` · +${xp} XP` : ""}</p>
          <p id="d-again-note" class="duel-note" hidden></p><p class="duel-err" id="d-err" role="alert"></p>
          <div class="actions" style="justify-content:center"><button type="button" class="btn btn-grad" id="d-again">⚔️ Дахин тулалдах</button><button type="button" class="btn btn-ghost" id="d-back">Буцах</button></div></div></div>
        <div class="card"><div class="card-head">Асуултын тойм</div><div class="card-body">${qs.map((q, i) => window.Quiz.questionCard(q, i, { picked: answers[i] ? answers[i][0] : null, reveal: true, total: qs.length })).join("")}</div></div>`;
      window.scrollTo(0, 0);
      $("d-back").addEventListener("click", () => exit(false));
      $("d-again").addEventListener("click", async (e) => {
        const b = e.currentTarget;
        b.disabled = true;
        const r = await open({ do: "create", from: room.code, fromKey: room.key, ...opts.make(v) }, room.owner);
        if (dead) return;
        if (r.error) { b.disabled = false; $("d-err").textContent = r.error; return; }
        stop();
        opts.onRoom(r.room);
      });
      rematchNote();
    }
    function rematchNote() {
      const p = $("d-again-note");
      if (!p || !v.next) return;
      p.hidden = false;
      p.textContent = `${v.foe.name} дахин тулалдъя гэж байна!`;
    }

    function stop() { dead = true; timers.forEach(clearTimeout); timers.clear(); }
    if (v.end) finish();
    else if (v.status === "open") waiting();
    else if (answers.length) ask();
    else countdown();
    later(poll, 1000);
    return stop;
  }

  /* Бүх ангийн тулаан: багш самбар дээрээс эхлүүлнэ, сурагч өөрийн байраа харна. */
  function mountClass(box, opts) {
    const room = opts.room;
    const qs = room.questions;
    let v = room;
    let dead = false;
    let ended = false;
    let offline = 0;
    const answers = [...(room.me.answers || [])];
    let sent = answers.length;
    const timers = new Set();
    const later = (f, ms) => { const t = setTimeout(() => { timers.delete(t); if (!dead) f(); }, ms); timers.add(t); };
    const stop = () => { dead = true; timers.forEach(clearTimeout); timers.clear(); };
    const $ = (id) => box.querySelector(`#${id}`);
    const clock = () => Date.now() + room.skew;
    const myScore = () => answers.reduce((n, [p, ms], i) => n + points(qs[i], p, ms), 0);
    const me = { code: room.code, key: room.key, pid: room.pid };
    const name = esc(room.me.name);

    async function poll() {
      const n = answers.length;
      const r = await call(n > sent ? { do: "answer", ...me, answers } : { do: "get", ...me });
      if (dead) return;
      if (r.ok) {
        offline = 0;
        sent = Math.max(sent, n);
        const was = v.status;
        v = r.body;
        room.skew = v.now - Date.now();
        if (ended) nextNote();
        else if (v.status === "gone") { gone("Тулаан хаагдлаа."); return; }
        else if (v.end) finish();
        else if (was === "open" && v.status === "live") countdown();
        else { note(); lobby(); }
      } else if (r.status === 404) { if (!ended) gone("Тулаан олдсонгүй."); return; }
      else { offline += 1; note(); }
      if (ended && (v.next || clock() - v.end > 600000)) return;
      // Тоглож байхад өөрийн хариултаа л илгээнэ; бусад үед хааяа асууна
      later(poll, offline ? 3000 : ended ? 4000 : answers.length > sent ? 300 : v.status === "open" ? 2000 : 2500);
    }
    function exit(leave) {
      if (leave) call({ do: "leave", ...me });
      remember(null);
      stop();
      opts.onExit();
    }
    function gone(text) {
      stop();
      remember(null);
      box.innerHTML = `<div class="card"><div class="card-body duel-mid">${window.Art.bear("think")}<h2>${text}</h2><button type="button" class="btn btn-grad" id="d-back">Буцах</button></div></div>`;
      $("d-back").addEventListener("click", () => exit(false));
    }
    function note() {
      const net = $("d-net");
      if (net) net.textContent = offline ? "📡 Интернэт тасарлаа. Дахин холбогдож байна…" : net.dataset.text || "";
      const rank = $("d-rank");
      if (rank) rank.textContent = v.rank || "—";
      const n = $("d-donen");
      if (n && v.count) n.textContent = `${v.count} сурагчаас ${v.doneCount} нь дууссан.`;
    }
    function lobby() {
      const el = $("d-names");
      if (!el || !v.names) return;
      $("d-size").textContent = `${v.names.length} / ${v.size} нэгдлээ`;
      el.innerHTML = v.names.map((n) => `<span>${esc(n)}</span>`).join("");
      if ($("d-start")) $("d-start").disabled = v.names.length < 2;
    }
    function groupWaiting() {
      box.innerHTML = `<div class="card"><div class="card-body duel-mid"><h2>${v.mine ? "Найзууддаа энэ кодыг хэлээрэй" : "Чи нэгдлээ"}</h2><div class="duel-code" data-nomath>${room.code}</div>
        <h2 id="d-size"></h2><div class="duel-names" id="d-names"></div><p>Бүгд нэгдмэгц тулаан өөрөө эхэлнэ.</p><p class="hint" id="d-net"></p><p class="duel-err" id="d-err" role="alert"></p>
        <div class="actions" style="justify-content:center">${v.mine ? '<button type="button" class="btn btn-grad" id="d-start">Хүлээлгүй эхлүүлэх</button>' : ""}<button type="button" class="btn btn-ghost" id="d-back">${v.mine ? "Болих" : "Гарах"}</button></div></div></div>`;
      $("d-back").addEventListener("click", () => exit(true));
      if (v.mine) $("d-start").addEventListener("click", async () => {
        const b = $("d-start");
        b.disabled = true;
        const r = await call({ do: "start", ...me });
        if (dead || v.status !== "open") return;
        if (r.ok && r.body.status === "live") { v = r.body; room.skew = v.now - Date.now(); countdown(); return; }
        b.disabled = false;
        $("d-err").textContent = r.ok ? "Дор хаяж 2 хүүхэд байх ёстой." : errText(r);
      });
      lobby();
    }
    function waiting() {
      if (v.size) { groupWaiting(); return; }
      box.innerHTML = `<div class="card"><div class="card-body duel-mid">${window.Art.bear("hi")}<h2>Чи нэгдлээ: ${name}</h2><p>Самбар дээр нэр чинь гарсан уу? Багш эхлүүлэхийг хүлээ.</p><p class="hint" id="d-net"></p><button type="button" class="btn btn-ghost" id="d-back">Гарах</button></div></div>`;
      $("d-back").addEventListener("click", () => exit(true));
    }
    function countdown() {
      box.innerHTML = `<div class="card"><div class="card-body duel-mid"><h2>Бэлэн үү?</h2><div class="duel-code" id="d-count"></div><p>${qs.length} асуулт. Зөв, хурдан хариулсан нь их оноо авна.</p></div></div>`;
      const tick = () => {
        if (ended) return;
        const left = Math.ceil((v.at - clock()) / 1000);
        if (left <= 0) { ask(); return; }
        $("d-count").textContent = left;
        later(tick, 150);
      };
      tick();
    }
    const frame = (mid) => `<div class="card mb"><div class="card-body arena">
        <div class="fighter"><div class="item-title">Оноо</div><div class="fighter-score">${myScore()}</div></div><div style="text-align:center">${mid}</div>
        <div class="fighter"><div class="item-title">Байр</div><div class="fighter-score" id="d-rank">—</div></div></div><p class="hint" id="d-net" style="text-align:center;margin:0"></p></div>`;
    const foot = '<div class="actions no-print" style="justify-content:center;margin-top:14px"><button type="button" class="btn btn-ghost btn-sm" id="d-quit">Тулаанаас гарах</button></div>';
    const after = () => { $("d-quit").addEventListener("click", () => { if (confirm("Тулаанаас гарах уу?")) exit(true); }); note(); };
    function allDone() {
      box.innerHTML = `${frame("")}<div class="card"><div class="card-body duel-mid">${window.Art.bear("yay")}<h2>Чи дууслаа!</h2><p id="d-donen"></p><p>Бусад нь дуусахаар дүн гарна.</p></div></div>`;
      note();
    }
    const ask = asker({ box, qs, answers, later, live: () => !ended, frame, foot, after, onDone: allDone });

    function finish() {
      ended = true;
      remember(null);
      const s = v.me;
      // Эхний 3 байр (цөөн сурагчтай бол талаас дээш) ялалтад тооцогдоно
      const win = s.score > 0 && v.rank !== null && v.rank <= Math.min(3, Math.floor(v.count / 2));
      const xp = s.n > 0 ? opts.onEnd({ win, right: s.right, total: qs.length, score: s.score, subject: v.subject, grade: v.grade, topicKey: v.topicKey }) : 0;
      box.innerHTML = `<div class="card mb"><div class="card-body duel-mid">${window.Art.bear(win || s.right * 2 >= qs.length ? "yay" : "hi")}<h2>${s.n ? `${v.rank}-р байр` : "Тулаан дууслаа"}</h2>
          <p>${v.count} сурагч оролцлоо. Чиний оноо <b>${s.score}</b>, зөв хариулт <b>${s.right} / ${qs.length}</b>${xp ? ` · +${xp} XP` : ""}</p>
          <p>${v.top.filter((t) => t.score > 0).map((t) => `${["🥇", "🥈", "🥉"][t.rank - 1]} ${esc(t.name)}`).join(" &nbsp; ")}</p>
          <div id="d-next"></div><p class="duel-err" id="d-err" role="alert"></p><button type="button" class="btn btn-ghost" id="d-back">Буцах</button></div></div>
        <div class="card"><div class="card-head">Асуултын тойм</div><div class="card-body">${qs.map((q, i) => window.Quiz.questionCard(q, i, { picked: answers[i] ? answers[i][0] : null, reveal: true, total: qs.length })).join("")}</div></div>`;
      window.scrollTo(0, 0);
      $("d-back").addEventListener("click", () => exit(false));
      nextNote();
    }
    // Багшийн тулаанд багш, сурагчдын тулаанд аль ч хүүхэд дараагийнхыг нээнэ
    function nextNote() {
      const el = $("d-next");
      if (!el) return;
      const want = v.next ? "⚔️ Дараагийн тулаанд нэгдэх" : v.size ? "⚔️ Дахин тулалдах" : "";
      if (!want || el.dataset.text === want) return;
      el.dataset.text = want;
      el.innerHTML = `<button type="button" class="btn btn-grad">${want}</button>`;
      el.firstElementChild.addEventListener("click", async (e) => {
        const b = e.currentTarget;
        b.disabled = true;
        const r = await open(v.next ? { do: "join", code: v.next } : { do: "create", size: v.size, from: room.code, ...opts.make(v) }, room.owner);
        if (dead) { if (!r.error) call({ do: "leave", code: r.room.code, key: r.room.key, pid: r.room.pid }); return; }
        if (r.error) { b.disabled = false; $("d-err").textContent = r.error; return; }
        stop();
        opts.onRoom(r.room);
      });
    }

    if (v.end) finish();
    else if (v.status === "open") waiting();
    else if (answers.length) ask();
    else countdown();
    later(poll, 1000);
    return stop;
  }

  window.Duel = { open, resume, mount, call };
})();
