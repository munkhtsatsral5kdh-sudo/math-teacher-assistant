(function () {
  const S = window.Store;
  const GUEST = window.Sync.GUEST;
  // Энэ төхөөрөмж дээр хэн сууж байгааг зөвхөн төхөөрөмж өөрөө санана.
  const mem = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, String(v)); } catch { /* ignore */ } },
  };
  const myId = () => mem.get("mta_student");
  const IDLE_MS = 30 * 60 * 1000;
  const touch = () => mem.set("mta_seen", Date.now());
  const SUBJ_KEY = "mta_subject";
  const SUBJ_OF = { math: "Математикийн", phys: "Физикийн" };
  // Монгол хэл нь тусдаа ганц хуудастай (/student/read) тул хаягаар нь танина, хадгалахгүй
  function subj() {
    if (currentView() === "read") return "mon";
    try { return localStorage.getItem(SUBJ_KEY) === "phys" && window.PhysBank ? "phys" : "math"; } catch (e) { return "math"; }
  }
  function setSubj(v) {
    try { localStorage.setItem(SUBJ_KEY, v === "phys" ? "phys" : "math"); } catch (e) { /* хадгалж чадахгүй бол математик */ }
  }
  const isPhysKey = (k) => /^f\d/.test(String(k || ""));
  // Сонгосон хичээлийн сан (математик эсвэл физик).
  const B = new Proxy({}, { get: (_, k) => (subj() === "phys" ? window.PhysBank : window.MathBank)[k] });
  const Q = window.Quiz;
  const esc = S.escapeHtml;

  const TITLES = {
    home: "Нүүр",
    lesson: "Хичээл",
    tasks: "Даалгаварууд",
    battle: "Battle Mode",
    assessment: "Оношлогоо",
    stats: "Дүн & Статистик",
    game: "Тоглоом",
    read: "Уншаад ойлгоё",
  };

  const ASSESS_LEVELS = [
    { key: "мэдлэг", label: "Мэдлэг", bank: 1, points: 6, count: 2 },
    { key: "ойлголт", label: "Ойлголт", bank: 1, points: 6, count: 3 },
    { key: "чадвар", label: "Чадвар", bank: 2, points: 7, count: 6 },
    { key: "хэрэглээ", label: "Хэрэглээ", bank: 3, points: 7, count: 4 },
  ];
  const ASSESS_MINUTES = 40;
  const PLACEMENT_OFFSETS = [0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 3, 3, 4];
  const { limitOf, points: battlePoints, COUNT: BATTLE_COUNT, MAX: BATTLE_MAX } = window.MBABattle;
  const BOTS = {
    easy: { name: "Робот Бага", acc: 0.5 },
    mid: { name: "Робот Дунд", acc: 0.65 },
    hard: { name: "Робот Их", acc: 0.8 },
  };

  const view = document.getElementById("view");
  let cleanup = null;
  const ui = { topicKey: null, practice: null, task: null, battle: null, assess: null, geval: null, nunit: null, ix1: {}, ix1Show: {}, lessonPart: "theory", example: null, mp: {}, mpShow: {}, mpLevel: "Мэдлэг, ойлголт", st: {}, stShow: {} };

  function getRank(xp) {
    if (xp >= 8000) return { name: "Mythical Glory", icon: "👑", next: null, nextXP: null, base: 8000 };
    if (xp >= 5000) return { name: "Mythic", icon: "🌟", next: "Mythical Glory", nextXP: 8000, base: 5000 };
    if (xp >= 3500) return { name: "Legend", icon: "🔱", next: "Mythic", nextXP: 5000, base: 3500 };
    if (xp >= 2000) return { name: "Epic", icon: "💎", next: "Legend", nextXP: 3500, base: 2000 };
    if (xp >= 1000) return { name: "Grand Master", icon: "💫", next: "Epic", nextXP: 2000, base: 1000 };
    if (xp >= 500) return { name: "Master", icon: "🏹", next: "Grand Master", nextXP: 1000, base: 500 };
    if (xp >= 200) return { name: "Elite", icon: "🛡️", next: "Master", nextXP: 500, base: 200 };
    return { name: "Warrior", icon: "⚔️", next: "Elite", nextXP: 200, base: 0 };
  }

  // Жинхэнэ бичлэг (XP нэмэхэд)
  const myRecord = (d) => d.students.find((s) => s.id === myId()) || null;
  // Харуулахад: сонгосон анги зөвхөн энэ төхөөрөмж дээр үйлчилнэ, багшийн жагсаалтыг өөрчлөхгүй.
  function me(data = S.load()) {
    const st = myRecord(data);
    if (!st) return null;
    const g = Number(mem.get("mta_grade"));
    return { ...st, grade: g >= 6 && g <= 9 ? g : st.grade };
  }

  const PAGES = {
    home: "/student/dashboard",
    lesson: "/student/lesson",
    tasks: "/student/assignments",
    battle: "/student/battle",
    assessment: "/student/assessment",
    stats: "/student/stats",
    game: "/student/game",
    read: "/student/read",
  };

  function currentView() {
    const last = location.pathname.split("/").filter(Boolean).pop() || "";
    const fromPath = {
      dashboard: "home",
      home: "home",
      lesson: "lesson",
      assignments: "tasks",
      tasks: "tasks",
      battle: "battle",
      assessment: "assessment",
      stats: "stats",
      game: "game",
      read: "read",
    };
    return fromPath[last] || "home";
  }

  function leaveHash() {
    const hash = location.hash.replace("#", "");
    if (!PAGES[hash]) return false;
    if (location.pathname !== PAGES[hash] || location.hash) {
      location.replace(PAGES[hash] + location.search);
      return true;
    }
    return false;
  }

  function applyPageQuery() {
    const q = new URLSearchParams(location.search);
    const topic = q.get("topic");
    const sj = q.get("subject");
    if (sj === "math" || sj === "phys") setSubj(sj);
    if (topic) { ui.topicKey = topic; setSubj(isPhysKey(topic) ? "phys" : "math"); }
    const task = q.get("task");
    if (task) ui.task = { id: task, answers: {}, started: Date.now() };
    if (q.get("play")) ui.game = q.get("play"); // нүүр хуудасны зургаас шууд тоглоом руу
    const tab = q.get("tab");
    if (tab === "theory" || tab === "example" || tab === "task") ui.lessonPart = tab;
    const nu = Number(q.get("nu"));
    const nv = Number(q.get("nv"));
    if (nu && nv) ui.nunit = { unit: nu, variant: nv, answers: {}, show: false, saved: false };
  }

  function emptyBox(title, text, link) {
    return `<div class="empty"><strong>${title}</strong>${text}${link ? `<div style="margin-top:12px">${link}</div>` : ""}</div>`;
  }

  function myAssignments(data, st) {
    if (!st.classId) return [];
    return data.assignments.filter((a) => a.classId === st.classId).sort((x, y) => new Date(y.createdAt) - new Date(x.createdAt));
  }

  const subjOfTask = (a) => (isPhysKey(a.topicKey || ((a.questions || [])[0] || {}).topicKey) ? "phys" : "math");
  const mySubjTasks = (data, st) => myAssignments(data, st).filter((a) => subjOfTask(a) === subj());
  // Нөгөө хичээлийн хийгээгүй даалгаврыг хүүхэд алдахгүй
  function otherTasksHtml(data, st) {
    const n = myAssignments(data, st).filter((a) => subjOfTask(a) !== subj() && !mySubmission(data, st, a.id)).length;
    const o = subj() === "phys" ? ["math", "Математикийн"] : ["phys", "Физикийн"];
    return n ? `<a class="other-tasks" href="/student/assignments?subject=${o[0]}"><b>${o[1]} ${n} даалгавар хүлээж байна</b><span>Үзэх →</span></a>` : "";
  }

  function mySubmission(data, st, assignmentId) {
    return data.submissions.find((s) => s.studentId === st.id && s.assignmentId === assignmentId) || null;
  }

  // Одоо сонгосон хичээлийн ажлууд. Устгагдсан даалгаврын хичээл мэдэгдэхгүй тул хоёуланд нь харагдана
  function myWork(data, st) {
    const daily = new Set(myDaily(data, st.id));
    const mine = data.attempts.filter((a) => a.studentId === st.id && (a.kind === "daily" ? daily.has(a) : (a.subject || (isPhysKey(a.topicKey) ? "phys" : "math")) === subj()));
    const subs = data.submissions.filter((s) => {
      const a = s.studentId === st.id && data.assignments.find((x) => x.id === s.assignmentId);
      return s.studentId === st.id && (!a || subjOfTask(a) === subj());
    });
    const avg = S.avg([...subs, ...mine.filter((a) => !["battle", "daily"].includes(a.kind))].map((x) => x.percent));
    return { mine, subs, avg };
  }

  function myMaterials(data, st, topicKey = null) {
    return data.materials
      .filter((m) => Number(m.grade) === Number(st.grade) && (!st.classId || !m.classId || m.classId === st.classId) && (topicKey ? m.topicKey === topicKey : isPhysKey(m.topicKey) === (subj() === "phys")))
      .sort((x, y) => new Date(y.createdAt) - new Date(x.createdAt));
  }

  function addXp(amount) {
    if (!amount) return;
    S.update((d) => {
      const st = myRecord(d);
      if (st) st.xp = (st.xp || 0) + amount;
    });
  }

  function saveAttempt(rec) {
    const st = me();
    S.update((d) => d.attempts.push({ id: S.uid("t"), studentId: st.id, grade: st.grade, at: new Date().toISOString(), ...(subj() === "phys" ? { subject: "phys" } : {}), ...rec }));
  }

  /* ---------------- Login ---------------- */
  const login = { cls: null, pick: null, error: "", busy: false };
  const loginShown = () => !document.getElementById("login").hidden;

  function enter() {
    mem.set("mta_grade", null);
    touch();
    login.pick = null;
    login.error = "";
    if (location.pathname === "/student/dashboard" || currentView() === "read" || ui.task || ui.game) render();
    else location.assign("/student/dashboard");
  }

  function signInGuest(grade) {
    S.update((d) => {
      const g = d.students.find((s) => s.id === GUEST);
      if (g) g.grade = grade;
      else d.students.push({ id: GUEST, name: "Зочин", grade, classId: null, xp: 0, createdAt: new Date().toISOString() });
    });
    mem.set("mta_student", GUEST);
    enter();
  }

  async function openClass(code) {
    login.busy = true;
    login.error = "";
    renderLogin();
    const r = await window.Cloud.call("/api/class", { code });
    login.busy = false;
    if (r.ok) {
      login.cls = { code, name: r.body.name, students: r.body.students.sort((x, y) => x.name.localeCompare(y.name, "mn")) };
      mem.set("mta_code", code);
    } else {
      if (r.status === 404) mem.set("mta_code", null);
      login.error = r.status === 404 ? "Ийм кодтой анги алга. Кодоо багшаасаа дахин асуугаарай."
        : r.status === 429 ? "Олон удаа оролдсон байна. 10 минутын дараа дахин оролдоорой."
          : r.status === 503 ? "Сайтын тохиргоо дуусаагүй байна. Зочноор ороорой."
            : "Интернэт холбогдохгүй байна. Дахин оролдох эсвэл зочноор ороорой.";
    }
    if (loginShown() && !me()) renderLogin();
  }

  // Нэвтрэх дэлгэцийн хүрээ: талын зураг, лого, мазаалай
  const loginFrame = (inner, title = "Сайн уу!") => `<div class="lg-sky">${window.GameArt.homeSky()}</div>
      <div class="lg">
        <a class="lg-logo" href="/"><img src="/logo-small.png" alt="" width="48" height="48">Багшийн туслах</a>
        <div class="lg-top"><h1 aria-label="${title}">${window.GameArt.logo([title])}</h1>${window.Art.bear("hi")}</div>
        ${inner}
      </div>`;

  function renderLogin() {
    document.getElementById("shell").hidden = true;
    const box = document.getElementById("login");
    box.hidden = false;
    const cls = login.cls;
    const pick = cls && cls.students.find((s) => s.id === login.pick);
    const error = `<p class="error" role="alert">${esc(login.error)}</p>`;

    let body;
    if (login.busy) {
      body = `<p class="hint" style="font-weight:800">⏳ Түр хүлээ…</p>`;
    } else if (pick) {
      body = `
        <form id="pin-form" class="form" novalidate>
          <p style="font-size:18px;font-weight:800;text-align:center;margin:4px 0">${esc(pick.name)}</p>
          <label class="field">Өөрийн нууц код<input id="l-pin" type="password" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="4 оронтой тоо" style="font-size:22px;letter-spacing:6px;text-align:center"></label>
          <button class="btn btn-grad" type="submit">Нэвтрэх</button>
          <button type="button" class="btn btn-ghost" id="l-no">Би биш, буцах</button>
          ${error}
          <p class="hint" style="margin:0">Кодоо мартсан бол багшаасаа асуугаарай.</p>
        </form>`;
    } else if (cls) {
      body = `
        <div class="hint" style="font-weight:800;margin-bottom:10px">${esc(cls.name)} анги. Нэр дээрээ дар:</div>
        ${cls.students.length ? `<div class="list">${cls.students.map((s) => `<button type="button" class="item" data-login="${esc(s.id)}"><span class="avatar sm purple">${esc(S.initials(s.name))}</span><span class="item-main"><span class="item-title" style="display:block">${esc(s.name)}</span></span></button>`).join("")}</div>` : `<p>Энэ ангид нэр бүртгэгдээгүй байна.</p>`}
        <p class="hint">Нэр чинь байхгүй бол багшдаа хэлээрэй.</p>
        <button type="button" class="btn btn-ghost btn-sm" id="l-other">Өөр ангийн код оруулах</button>`;
    } else {
      body = `
        <form id="code-form" class="form" novalidate>
          <label class="field">Ангийн код<input id="l-code" inputmode="numeric" maxlength="5" autocomplete="off" placeholder="Багшийн өгсөн 5 оронтой тоо" value="${esc(mem.get("mta_code") || "")}"></label>
          <button class="btn btn-grad" type="submit">Үргэлжлүүлэх</button>
          ${error}
        </form>`;
    }

    box.innerHTML = loginFrame(`<div class="lg-cards${pick ? " one" : ""}">
        <section class="lg-card"><h2>${pick || cls ? "Нэвтрэх" : "Ангийн кодтой"}</h2>${pick || cls ? "" : "<p>Дүн чинь багшид чинь харагдана.</p>"}${body}</section>
        ${pick ? "" : `<section class="lg-card"><h2>Зочноор</h2><p>Кодгүй бол ангиа сонгоод шууд ор. Дүн чинь зөвхөн энэ төхөөрөмжид үлдэнэ.</p>
          <div class="lg-grades">${[6, 7, 8, 9].map((g) => `<button type="button" data-guest="${g}" aria-label="${g}-р анги"><b>${g}</b>-р анги</button>`).join("")}</div></section>`}
      </div>
      <a class="lg-home" href="/">← Нүүр хуудас</a>`);

    const on = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener("click", fn); };
    on("l-no", () => { login.pick = null; login.error = ""; renderLogin(); });
    on("l-other", () => { login.cls = null; mem.set("mta_code", null); login.error = ""; renderLogin(); });
    box.querySelectorAll("[data-login]").forEach((b) => b.addEventListener("click", () => {
      login.pick = b.dataset.login;
      login.error = "";
      renderLogin();
      window.scrollTo(0, 0);
      document.getElementById("l-pin").focus();
    }));
    box.querySelectorAll("[data-guest]").forEach((b) => b.addEventListener("click", () => signInGuest(Number(b.dataset.guest))));
    const codeForm = document.getElementById("code-form");
    if (codeForm) codeForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const code = document.getElementById("l-code").value.trim();
      if (!/^\d{5}$/.test(code)) { codeForm.querySelector(".error").textContent = "Код 5 оронтой тоо байна."; return; }
      openClass(code);
    });
    const pinForm = document.getElementById("pin-form");
    if (pinForm) pinForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const pin = document.getElementById("l-pin").value.trim();
      const err = pinForm.querySelector(".error");
      if (!/^\d{4}$/.test(pin)) { err.textContent = "Нууц код 4 оронтой тоо байна."; return; }
      const btn = pinForm.querySelector("button[type=submit]");
      btn.disabled = true;
      err.textContent = "Шалгаж байна…";
      const bad = await window.Sync.login({ code: cls.code, id: pick.id, pin });
      if (!bad) { enter(); sendLabs(); return; }
      if (me()) return; // хүлээж байхдаа зочноор орсон
      login.error = bad;
      renderLogin();
      const input = document.getElementById("l-pin");
      if (input) input.focus();
    });
  }

  // Нэвтрэх дэлгэцийг нээнэ. Таблет ангийн кодоо санаж байвал нэрсийг шууд татна.
  function showLogin() {
    const code = mem.get("mta_code");
    if (code && !login.cls && !login.busy) openClass(code);
    else renderLogin();
  }

  // Таблет олон хүүхдийн гараар дамждаг тул удаан завсарласны дараа хэн болохыг асууна.
  function renderStillYou(st, onYes) {
    document.getElementById("shell").hidden = true;
    const box = document.getElementById("login");
    box.hidden = false;
    box.innerHTML = loginFrame(`<div class="lg-cards one"><section class="lg-card">
        <h2>Чи ${esc(st.name)} мөн үү?</h2>
        <div class="form"><button type="button" class="btn btn-grad" id="l-yes">Тийм, үргэлжлүүлье</button>
        <button type="button" class="btn btn-ghost" id="l-no">Үгүй, би өөр хүүхэд</button></div></section></div>`);
    document.getElementById("l-yes").addEventListener("click", () => { touch(); onYes(); });
    document.getElementById("l-no").addEventListener("click", () => { window.Sync.logout(); mem.set("mta_grade", null); onYes(); });
  }

  /* ---------------- Chrome ---------------- */
  function renderChrome(data, st) {
    document.body.dataset.subj = subj();
    const cls = data.classes.find((c) => c.id === st.classId);
    document.getElementById("me-name").textContent = st.name;
    document.getElementById("me-avatar").textContent = S.initials(st.name);
    document.getElementById("me-role").textContent = `${st.grade}-р анги${cls ? ` · ${cls.name}` : ""} · Сурагч`;
    const gradeSwitch = document.getElementById("grade-switch");
    if (gradeSwitch) {
      gradeSwitch.value = String(st.grade);
      if (!gradeSwitch.dataset.bound) {
        gradeSwitch.dataset.bound = "1";
        gradeSwitch.addEventListener("change", () => {
          const grade = Number(gradeSwitch.value);
          if (![6, 7, 8, 9].includes(grade)) return;
          mem.set("mta_grade", grade);
          ui.topicKey = null;
          ui.practice = null;
          render();
        });
      }
    }
    document.querySelectorAll("#subject-switch [data-subj]").forEach((b) => {
      b.classList.toggle("active", b.dataset.subj === subj());
      if (b.dataset.bound) return;
      b.dataset.bound = "1";
      b.addEventListener("click", () => {
        if (b.dataset.subj === subj()) return;
        if (busy() && !window.confirm("Эхэлсэн ажил чинь хадгалагдахгүй. Хичээл солих уу?")) return;
        if (b.dataset.subj === "mon") { location.assign(PAGES.read); return; }
        setSubj(b.dataset.subj);
        if (currentView() === "read") { location.assign(PAGES.home); return; }
        history.replaceState(null, "", location.pathname); // хаяг дахь хуучин ?subject= шинэчлэхэд буцааж солихоос сэргийлнэ
        Object.assign(ui, { game: null, task: null, topicKey: null, practice: null, example: null, battle: null, assess: null, geval: null, nunit: null, lessonPart: "theory" });
        render();
      });
    });
    document.getElementById("today").textContent = S.mnDate();
    const r = getRank(st.xp || 0);
    document.getElementById("xp-chip").textContent = `${r.icon} ${st.xp || 0} XP`;
    const v = currentView();
    document.getElementById("topbar-title").textContent = TITLES[v];
    document.title = `${TITLES[v]} · Багшийн туслах`;
    document.querySelectorAll(".nav a[data-view]").forEach((a) => a.classList.toggle("active", a.dataset.view === v));
    const pending = mySubjTasks(data, st).filter((a) => !mySubmission(data, st, a.id)).length;
    const badge = document.getElementById("task-badge");
    badge.hidden = pending === 0;
    badge.textContent = pending;
  }

  /* ---------------- Home ---------------- */
  /* ---------------- Өнөөдрийн сорил ---------------- */
  // Хариулт нь mta_daily_math, mta_daily_phys-д хадгалагдана: { id, day, grade, a: [0-р хариулт, 1-р хариулт] }. Хоёуланг бодоход дүн нэг удаа бичигдэнэ.
  // Хичээл тус бүр өөрийн сорилтой. 2026.12.19-өөс өмнөх бүртгэл хоёр хичээлийнх байсан тул хоёуланд нь тооцно.
  const OLD_DAILY = /^daily-.*-\d{4}-\d\d-\d\d$/;
  const myDaily = (data, id) => data.attempts.filter((a) => a.studentId === id && a.kind === "daily" && (OLD_DAILY.test(a.id) || (a.subject || "math") === subj()));
  const dailyDays = (data, id) => myDaily(data, id).map((a) => a.variant);
  const dailyKey = () => `mta_daily_${subj()}`;
  function dailyState(st) {
    let v = null;
    try { v = JSON.parse(mem.get(dailyKey()) || "null"); } catch { /* ignore */ }
    const day = window.Daily.today();
    return v && v.id === st.id && v.day === day && v.grade === st.grade && Array.isArray(v.a) ? v : { id: st.id, day, grade: st.grade, a: [], step: 0 };
  }

  function dailyHtml(data, st) {
    const D = window.Daily;
    const days = dailyDays(data, st.id);
    const { questions, fact } = D.forDay(st.grade, subj() === "phys");
    const v = dailyState(st);
    const done = days.includes(v.day);
    const streak = D.streak(days);
    const n = D.dayNo();
    const week = Array.from({ length: 7 }, (_, i) => D.dayKey(n - 6 + i));
    const dots = week.map((k, i) => `<span title="${k}" style="width:22px;height:22px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:12px;${days.includes(k) ? "background:var(--green);color:#fff" : `border:2px ${i === 6 ? "solid var(--primary)" : "dashed var(--line)"}`}">${days.includes(k) ? "✓" : ""}</span>`).join("");
    const head = `<div class="actions" style="gap:6px;margin-bottom:12px" aria-label="Сүүлийн 7 хоног">${dots}<span class="hint">${streak > 1 ? `🔥 ${streak} өдөр дараалан` : days.length ? `Нийт ${days.length} өдөр бодсон` : "Сүүлийн 7 хоног"}</span></div>`;
    const card = (i, reveal) => `${window.Quiz.questionCard({ ...questions[i], topicKey: "" }, i, { picked: v.a[i] ?? null, reveal, showMeta: false })}`;
    const factBox = `<div class="solution" style="font-size:15px"><b>${fact.icon} Чи мэдэх үү?</b><br>${esc(fact.text)}</div>`;
    let body;
    if (done) {
      const mine = myDaily(data, st.id).find((a) => a.variant === v.day);
      body = `<p style="font-weight:800;margin:0 0 10px">${mine.correct === 2 ? "🎉 Хоёуланг нь зөв бодлоо!" : mine.correct === 1 ? "👏 Нэгийг нь зөв бодлоо!" : "💪 Оролдсон чинь сайн хэрэг!"} Маргааш шинэ сорил гарна.</p>${factBox}${v.a.length === 2 ? `<details style="margin-top:12px"><summary>Бодлого, тайлбарыг дахин харах</summary><div style="margin-top:10px">${card(0, true)}${card(1, true)}</div></details>` : ""}`;
    } else {
      const i = v.step ? 1 : 0;
      const answered = v.a[i] != null;
      body = `${card(i, answered)}${answered ? `<button type="button" class="btn btn-grad" id="daily-next" style="margin-top:10px">${i === 0 ? "Дараагийн бодлого →" : "Дуусгах: сонирхолтой баримт →"}</button>` : ""}`;
    }
    return `<div class="card mb" id="daily"><div class="card-head"><span>🌟 Өнөөдрийн сорил</span><span class="pill pill-blue">${done ? "Дууссан ✓" : `${v.step ? 2 : 1} / 2`}</span></div><div class="card-body">${head}${body}</div></div>`;
  }

  function bindDaily(st) {
    const box = document.getElementById("daily");
    const redraw = () => { renderHome(); const el = document.getElementById("daily"); if (el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start" }); };
    box.querySelectorAll(".opt:not([disabled])").forEach((b) => b.addEventListener("click", () => {
      const v = dailyState(st);
      const i = Number(b.dataset.q);
      if (v.a[i] != null || i !== (v.step ? 1 : 0)) { redraw(); return; }
      v.a[i] = Number(b.dataset.opt);
      mem.set(dailyKey(), JSON.stringify(v));
      redraw();
    }));
    const next = document.getElementById("daily-next");
    if (next) next.addEventListener("click", () => {
      const v = dailyState(st);
      if (!v.step) { v.step = 1; mem.set(dailyKey(), JSON.stringify(v)); redraw(); return; }
      if (v.a.length === 2 && !dailyDays(S.load(), st.id).includes(v.day)) {
        const { questions } = window.Daily.forDay(st.grade, subj() === "phys");
        const correct = questions.filter((q, i) => v.a[i] === q.answer).length;
        S.update((d) => d.attempts.push({ id: `daily-${st.id}-${v.day}-${subj()}`, ...(subj() === "phys" ? { subject: "phys" } : {}), studentId: st.id, grade: st.grade, at: new Date().toISOString(), kind: "daily", variant: v.day, correct, total: 2, percent: correct * 50 }));
        addXp(5 + correct * 10);
        S.toast(`+${5 + correct * 10} XP`);
        renderChrome(S.load(), me());
      }
      redraw();
    });
  }

  /* ---------------- Нүүрний зураг, мазаалай ---------------- */
  function heroHtml(data, st) {
    const done = dailyDays(data, st.id).includes(window.Daily.today());
    const r = getRank(st.xp || 0);
    const pct = r.nextXP ? Math.round(((st.xp - r.base) / (r.nextXP - r.base)) * 100) : 100;
    return `<section class="hero">
      ${window.Art.scene()}
      <div class="hero-text">
        <h1>Сайн уу, ${esc(st.name)}!</h1>
        <p>${st.grade}-р анги · ${subj() === "phys" ? "Физик" : "Математик"}</p>
        <div class="hero-xp"><b>${r.icon} ${esc(r.name)}</b><span class="meter"><span style="width:${pct}%"></span></span><b>${st.xp || 0} XP</b></div>
      </div>
      <a class="btn hero-go" href="${done ? "/student/lesson" : "#daily"}">${done ? "Хичээлээ үзэх" : "Өнөөдрийн сорилыг бодох"}</a>
      <div class="hero-mm"><span class="bubble">${done ? "Өнөөдрийн сорил дууссан, сайн байна!" : "Надтай хамт бодох уу?"}</span>${window.Art.bear(done ? "yay" : "hi")}</div>
    </section>`;
  }

  // Нүүрний зурагтай 4 товч. Тоглоом нэмэгдэхэд энд өөрчлөхгүй: шинэ тоглоом renderGame-д орно
  function homeCards(st) {
    const A = window.GameArt;
    const card = (k, name, href, note) => `<a class="gh" href="${href}" aria-label="${name}">${A.covers[k](subj() === "phys")}<i>${note}</i></a>`;
    const lesson = card("lesson", "Хичээл", "/student/lesson", "Онол, бодлого");
    const games = card("games", "Тоглоом", "/student/game", "Бүх тоглоом");
    const battle = card("battle", "Battle", "/student/battle", "Найзтайгаа");
    return subj() === "phys"
      ? lesson + games + card("lab", "Физикийн лаборатори", "/fizlab", "Туршилт хий") + battle
      : lesson + games + battle + card("level", "Түвшин", "/student/assessment", "Өөрийгөө шалга");
  }

  // Тухайн ангийн сэдвүүд: хараахан бодоогүй эхний сэдвээс эхлэн 8 хүртэлх карт
  function topicsHtml(st, byTopic) {
    const all = B.topicsOf(st.grade);
    if (!all.length) return "";
    const first = all.findIndex((t) => !byTopic[t.key]);
    const from = Math.max(0, Math.min(first < 0 ? 0 : first, all.length - 8));
    return `<section class="mb"><div class="home-head"><h2>Сэдвээ сонго</h2><a href="/student/lesson">Бүх ${all.length} сэдэв →</a></div>
      <div class="topic-grid">${all.slice(from, from + 8).map((t, i) => {
        const p = byTopic[t.key] ? S.avg(byTopic[t.key]) : null;
        return `<a class="topic-card" href="/student/lesson?topic=${encodeURIComponent(t.key)}"><span class="topic-no">${from + i + 1}</span><b>${esc(B.niceTitle(t.title))}</b><span class="topic-state">${p == null ? "Эхлэх" : `<span class="meter"><span style="width:${p}%"></span></span>${p}%`}</span></a>`;
      }).join("")}</div></section>`;
  }

  function renderHome() {
    const data = S.load();
    const st = me(data);
    const { mine, subs, avg } = myWork(data, st);
    const wins = mine.filter((a) => a.kind === "battle" && a.win).length;
    const diag = data.attempts.filter((a) => a.studentId === st.id && a.kind === "assessment" && (a.subject || "math") === subj()).sort((x, y) => new Date(y.at) - new Date(x.at))[0];

    const pending = mySubjTasks(data, st).filter((a) => !mySubmission(data, st, a.id));
    const pendingHtml = !st.classId
      ? emptyBox("Зочноор үзэж байна", "Дүн чинь зөвхөн энэ төхөөрөмжид үлдэнэ. Багшийн сурагч бол «Гарах» дараад кодоороо ороорой.")
      : pending.length
        ? `<div class="list">${pending.slice(0, 5).map((a) => {
          const due = S.dueLabel(a.due);
          return `<a class="item" href="/student/assignments?task=${encodeURIComponent(a.id)}"><div class="item-icon">${a.kind === "exam" ? "🧪" : "📝"}</div><div class="item-main"><div class="item-title">${esc(a.title)}</div><div class="item-sub">${a.questions.length} асуулт${a.minutes ? ` · ${a.minutes} минут` : ""}</div></div><span class="pill ${due.urgent ? "pill-red" : "pill-blue"}">${due.label}</span></a>`;
        }).join("")}</div>`
        : emptyBox("Хүлээгдэж буй даалгавар алга", "Шинэ даалгавар ирэхэд энд гарна.");

    const mats = myMaterials(data, st).slice(0, 4);
    const matsHtml = mats.length
      ? `<div class="list">${mats.map((m) => `<a class="item" href="/student/lesson?topic=${encodeURIComponent(m.topicKey)}"><div class="item-icon">📘</div><div class="item-main"><div class="item-title">${esc(m.title)}</div><div class="item-sub">${esc(B.topicTitle(m.topicKey))} · ${S.shortDate(m.createdAt)}</div></div></a>`).join("")}</div>`
      : emptyBox("Шинэ материал алга", "Багш материал нийтлэхэд энд гарна.");

    const practice = data.attempts.filter((a) => a.studentId === st.id && a.kind === "practice" && a.grade === st.grade && isPhysKey(a.topicKey) === (subj() === "phys"));
    const byTopic = {};
    practice.forEach((a) => { (byTopic[a.topicKey] ||= []).push(a.percent); });
    const weakest = Object.entries(byTopic).map(([k, v]) => ({ k, a: S.avg(v) })).sort((x, y) => x.a - y.a)[0];
    let suggest;
    if (!diag) {
      suggest = `<div class="item"><div class="item-icon">🎯</div><div class="item-main"><div class="item-title">Оношлогоо өгөөрэй</div><div class="item-sub">15 асуултаар өөрийн түвшнээ тогтооно.</div></div><a class="btn btn-sm" href="/student/assessment">Эхлэх</a></div>`;
    } else if (weakest && weakest.a < 80) {
      suggest = `<div class="item"><div class="item-icon">📚</div><div class="item-main"><div class="item-title">${esc(B.topicTitle(weakest.k))}</div><div class="item-sub">Дасгалын дундаж ${weakest.a}% — дахин давтахад тохиромжтой.</div></div><a class="btn btn-sm" href="/student/lesson?topic=${encodeURIComponent(weakest.k)}">Давтах</a></div>`;
    } else {
      const next = B.topicsOf(st.grade).find((t) => !byTopic[t.key]);
      suggest = !B.topicsOf(st.grade).length
        ? `<a class="item" href="/fizlab"><div class="item-icon">🔬</div><div class="item-main"><div class="item-title">Физик лаборатори</div><div class="item-sub">${st.grade}-р ангийн физикийн хичээл удахгүй нэмэгдэнэ. Одоохондоо туршилт хийгээрэй.</div></div></a>`
        : next
        ? `<div class="item"><div class="item-icon">🚀</div><div class="item-main"><div class="item-title">${esc(B.niceTitle(next.title))}</div><div class="item-sub">Хараахан дасгал хийгээгүй сэдэв.</div></div><a class="btn btn-sm" href="/student/lesson?topic=${encodeURIComponent(next.key)}">Эхлэх</a></div>`
        : `<div class="item"><div class="item-icon">🏆</div><div class="item-main"><div class="item-title">Бүх сэдвээр дасгал хийсэн байна</div><div class="item-sub">Battle Mode-д өрсөлдөж XP цуглуулаарай.</div></div><a class="btn btn-sm" href="/student/battle">Battle</a></div>`;
    }

    const peers = data.students.filter((s) => (st.classId ? s.classId === st.classId : s.id === st.id)).sort((x, y) => (y.xp || 0) - (x.xp || 0)).slice(0, 5);
    const colors = ["#eab308", "#7c3aed", "#16a34a", "#0891b2", "#ef4444"];
    const lb = `<div class="list">${peers.map((p, i) => `<div class="item" style="${p.id === st.id ? "border-color:var(--primary);background:var(--primary-soft)" : ""}"><b style="width:18px">${i + 1}</b><span class="avatar sm" style="background:${colors[i]}">${esc(S.initials(p.name))}</span><div class="item-main"><div class="item-title">${esc(p.name)}${p.id === st.id ? " (Би)" : ""}</div></div><b>${p.xp || 0} XP</b></div>`).join("")}</div>`;

    view.innerHTML = `
      ${heroHtml(data, st)}
      ${otherTasksHtml(data, st)}
      <nav class="gh-list four" aria-label="Юу хийх вэ">${homeCards(st)}</nav>
      ${topicsHtml(st, byTopic)}
      ${dailyHtml(data, st)}
      ${st.classId ? `<div class="grid grid-3 mb">
        <div class="card metric"><div class="metric-icon bg-green">📝</div><div class="metric-value">${subs.length}</div><div class="metric-label">Илгээсэн даалгавар</div></div>
        <div class="card metric"><div class="metric-icon bg-blue">📈</div><div class="metric-value">${avg == null ? "—" : `${avg}%`}</div><div class="metric-label">Дундаж дүн</div></div>
        <div class="card metric"><div class="metric-icon bg-purple">⚡</div><div class="metric-value">${wins}</div><div class="metric-label">Battle ялалт</div></div>
      </div>` : ""}
      <div class="grid ${st.classId ? "grid-2-1" : ""} mb">
        ${st.classId ? `<div class="card"><div class="card-head"><span>Хүлээгдэж буй даалгавар</span><a href="/student/assignments">Бүгд →</a></div><div class="card-body">${pendingHtml}</div></div>` : ""}
        <div class="card"><div class="card-head"><span>Санал болгох</span></div><div class="card-body">${suggest}${diag ? `<p class="hint" style="margin:10px 0 0">Сүүлийн оношлогоо: ${diag.percent}% · ${diag.placement}-р ангийн түвшин</p>` : ""}</div></div>
      </div>
      ${st.classId ? `<div class="grid grid-2">
        <div class="card"><div class="card-head"><span>Багшийн шинэ материал</span><a href="/student/lesson">Хичээл →</a></div><div class="card-body">${matsHtml}</div></div>
        <div class="card"><div class="card-head"><span>🏆 ${st.classId ? "Ангийн" : `${st.grade}-р ангийн`} лидерборд</span></div><div class="card-body">${lb}</div></div>
      </div>` : `<p class="hint">Зочноор үзэж байна: дүн чинь зөвхөн энэ төхөөрөмжид үлдэнэ. Багшийн сурагч бол «Гарах» дараад кодоороо ороорой.</p>`}
      <div id="offline-box" style="margin-top:20px"></div>`;
    view.querySelectorAll('a[href="#daily"]').forEach((go) => go.addEventListener("click", (e) => { e.preventDefault(); document.getElementById("daily").scrollIntoView({ behavior: "smooth", block: "center" }); }));
    bindDaily(st);
    window.Offline.paint();
  }

  /* ---------------- Lesson ---------------- */
  function renderLesson() {
    const data = S.load();
    const st = me(data);
    const topics = B.topicsOf(st.grade);
    if (!ui.topicKey || !topics.some((t) => t.key === ui.topicKey)) ui.topicKey = topics[0].key;
    const topic = topics.find((t) => t.key === ui.topicKey);
    const practiceOf = (k) => S.avg(data.attempts.filter((a) => a.studentId === st.id && a.kind === "practice" && a.topicKey === k).map((a) => a.percent));

    let n = 0;
    const list = B.contentUnits(st.grade).map((unit) => {
      const items = unit.topics.map((t) => {
        n += 1;
        const p = practiceOf(t.key);
        const mats = myMaterials(data, st, t.key).length;
        const bankN = stCount(t.key) || mpCount(t.key);
        return `<button type="button" class="item ${t.key === ui.topicKey ? "active" : ""}" data-topic="${t.key}"><div class="item-icon">${n}</div><div class="item-main"><div class="item-title">${esc(B.niceTitle(t.title))}</div><div class="item-sub">${bankN ? `${bankN} даалгавар · ` : ""}${mats ? `📘 ${mats} материал · ` : ""}${p == null ? "Дасгал хийгээгүй" : `Дасгал ${p}%`}</div></div></button>`;
      }).join("");
      return `<div class="list-group">${esc(unit.name)}</div>${items}`;
    }).join("");

    const units = B.unitsFor(topic.key).filter((u) => u.theory);
    const labs = B.labsFor ? B.labsFor(topic.key) : [];
    const mats = myMaterials(data, st, topic.key);
    const practice = ui.practice && ui.practice.topicKey === topic.key ? ui.practice : null;

    let practiceHtml;
    if (!practice) {
      practiceHtml = `<p class="hint" style="margin:0 0 12px">5 асуулт. Хариулт бүрийн дараа зөв хариу, бодолт харагдана. Зөв хариулт бүрт +10 XP.</p><button type="button" class="btn btn-grad" id="start-practice">▶ Дасгал эхлүүлэх</button>`;
    } else {
      const answered = Object.keys(practice.answers).length;
      const done = answered === practice.questions.length;
      const sc = Q.score(practice.questions, practice.answers);
      practiceHtml = `
        <div class="actions" style="justify-content:space-between;margin-bottom:10px"><span class="hint" style="font-weight:800">${answered} / ${practice.questions.length} хариулсан</span>${done ? `<span class="pill ${S.scoreClass(sc.percent)}">${sc.correct}/${sc.total} · ${sc.percent}%</span>` : ""}</div>
        ${practice.questions.map((q, i) => Q.questionCard(q, i, { picked: practice.answers[i] ?? null, reveal: practice.answers[i] != null, total: practice.questions.length })).join("")}
        ${done ? `<div class="mm-result">${window.Art.bear(sc.percent >= 80 ? "yay" : "think")}<div><b>${sc.percent >= 80 ? "Мундаг байна!" : sc.percent >= 50 ? "Сайн байна, дахиад нэг оролдъё!" : "Зүгээр ээ, бодолтыг нь хараад дахин оролдоорой."}</b><br>${sc.total}-аас ${sc.correct} зөв</div></div><div class="actions" style="margin-top:14px"><button type="button" class="btn" id="again">🔄 Дахин дасгал хийх</button><a class="btn btn-ghost" href="/student/battle">⚡ Battle-д шалгах</a></div>` : ""}`;
    }

    const part = ui.lessonPart || "theory";
    const unit1 = topic.key === "9-0" || topic.key === "9-1";
    const tabBtn = (id, label) => `<button type="button" class="${part === id ? "active" : ""}" data-part="${id}">${label}</button>`;
    let panel;
    if (part === "example") {
      const stu = stUnit(topic.key);
      if (stu) {
        const samples = [];
        stu.criteria.forEach((c) => { const p = c.levels[0] && c.levels[0].problems[0]; if (p) samples.push(p); });
        panel = samples.map((p) => stProblem(p, "example")).join("") || emptyBox("Жишээ алга", "");
      } else if (unit1 && window.IX1) {
        const samples = [];
        window.IX1.criteria.forEach((c) => { const p = c.levels[0] && c.levels[0].problems[0]; if (p) samples.push(p); });
        panel = samples.map((p) => ix1Problem(p, "example")).join("") || emptyBox("Жишээ алга", "");
      } else {
        if (!ui.example || ui.example.topicKey !== topic.key) ui.example = { topicKey: topic.key, q: B.buildQuestions({ grade: st.grade, topicKey: topic.key, count: 1 })[0] };
        panel = `<p class="hint">Жишээг бодолттой нь уншаад, дараа нь Даалгавар товчоор өөрөө бод.</p>${Q.questionCard(ui.example.q, 0, { reveal: true, picked: ui.example.q.answer, total: 1 })}`;
      }
    } else if (part === "task") {
      const stu = stUnit(topic.key);
      const mp = mpUnit(topic.key);
      const blocks = [];
      if (stu) {
        const nu = window.NU && window.NU.units.find((u) => u.n === stu.n);
        const links = nu ? `<div class="actions" style="flex-wrap:wrap;margin:8px 0">${nu.variants.map((v) => `<a class="btn btn-sm" href="/student/assessment?nu=${nu.n}&nv=${v.v}">Нэгжийн үнэлгээ ${v.v}</a>`).join("")}</div>` : "";
        blocks.push(`<p class="hint">${esc(stu.name)} · ${stu.count} даалгавар. Бодоод <b>Бодолт</b> дээр дарж зөв хариутай тулга.</p>${links}${stHtml(stu)}`);
      }
      if (mp) {
        const lv = mp.levels.find((l) => l.name === ui.mpLevel) || mp.levels[0];
        blocks.push(`<h3 style="margin:18px 0 8px">Нэмэлт сонгох бодлого</h3>
          <p class="hint">${esc(mp.name)}. Танин мэдэхүйн түвшингээ сонгоод бод. Сонгосны дараа <b>Шалгах</b> дээр дар.</p>
          <div class="seg">${mp.levels.map((l) => `<button type="button" class="${l.name === lv.name ? "active" : ""}" data-mplevel="${esc(l.name)}">${esc(l.name)} · ${l.problems.length}</button>`).join("")}</div>
          ${lv.problems.map(mpProblem).join("")}`);
      }
      if (!stu && unit1 && window.IX1) {
        blocks.push(`<p class="hint">Бодлогоо өөрөө бод. Дуусаад <b>Бодолт</b> дээр дарж зөв хариутай тулга.</p>${ix1Html("task")}`);
      }
      panel = blocks.length ? `<div class="card-journey"><h3>5 асуултын дасгал</h3>${practiceHtml}</div><h3 style="margin:22px 0 8px">Бусад бодлого</h3>${blocks.join("")}` : practiceHtml;
    } else {
      panel = `
        <h3 style="font-size:14px;margin-bottom:6px">Суралцахуйн зорилт</h3>
        <ul class="objectives">${topic.objectives.map((o) => `<li>${esc(o)}</li>`).join("")}</ul>
        ${units.length ? `<h3 style="font-size:14px;margin:16px 0 8px">Онол</h3>${units.map((u) => `<div class="theory"><strong>${esc(u.name)}</strong>${esc(u.theory)}${u.art || ""}</div>`).join("")}` : ""}
        ${labs.length ? `<h3 style="font-size:14px;margin:16px 0 8px">🔬 Лабораторид туршиж үз</h3><div class="list">${labs.map((l) => `<a class="item" href="/fizlab" data-grade="${l.grade}"><div class="item-icon">№${l.n}</div><div class="item-main"><div class="item-title">${esc(l.title)}</div><div class="item-sub">Физик лаборатори · ${l.grade}-р анги · №${l.n}</div></div></a>`).join("")}</div>` : ""}
        <h3 style="font-size:14px;margin:16px 0 8px">Багшийн материал</h3>
        ${mats.length ? mats.map((m) => `<div class="material"><div class="item-title">${esc(m.title)}</div><div class="item-sub">${S.shortDate(m.createdAt)}</div><div class="material-body">${esc(m.body)}</div>${m.link ? `<div style="margin-top:6px"><a href="${esc(m.link)}" target="_blank" rel="noopener">Холбоос нээх</a></div>` : ""}</div>`).join("") : `<p class="hint">Багш материал нийтлэхэд энд гарна.</p>`}`;
    }

    view.innerHTML = `
      <div class="grid grid-1-2">
        <div class="card" style="align-self:start"><div class="card-head">${st.grade}-р анги · ${esc(B.unitName(topic.key) || "Нэгж")}</div><div class="card-body list topic-list">${list}</div></div>
        <div class="grid" style="align-content:start">
          <div class="card"><div class="card-head"><span>${esc(B.unitName(topic.key))} · ${esc(B.niceTitle(topic.title))}</span><span class="pill pill-purple">${esc(topic.level)}</span></div><div class="card-body">
            <div class="seg" id="lesson-parts">${tabBtn("theory", "ОНОЛ")}${tabBtn("example", "ЖИШЭЭ")}${tabBtn("task", "ДААЛГАВАР")}</div>
            <p class="hint">Эхлээд онолоо унш. Дараа нь жишээг хар. Тэгээд даалгавраа өөрөө бод.</p>
            ${panel}
          </div></div>
        </div>
      </div>`;

    view.querySelectorAll("[data-part]").forEach((b) => b.addEventListener("click", () => { ui.lessonPart = b.dataset.part; renderLesson(); }));
    view.querySelectorAll("[data-topic]").forEach((b) => b.addEventListener("click", () => { ui.topicKey = b.dataset.topic; ui.practice = null; ui.lessonPart = "theory"; renderLesson(); }));
    if (part === "task" && stUnit(topic.key)) bindSt();
    if (part === "task" && mpUnit(topic.key)) bindMp();
    if (part === "task" && !stUnit(topic.key) && unit1) bindIx1();
    const startBtn = document.getElementById("start-practice");
    const begin = () => { ui.practice = { topicKey: topic.key, questions: B.buildQuestions({ grade: st.grade, topicKey: topic.key, count: 5 }), answers: {}, saved: false }; renderLesson(); };
    if (startBtn) startBtn.addEventListener("click", begin);
    const again = document.getElementById("again");
    if (again) again.addEventListener("click", begin);
    view.querySelectorAll(".opt[data-q]").forEach((b) => b.addEventListener("click", () => {
      const p = ui.practice;
      const i = Number(b.dataset.q);
      if (!p || p.answers[i] != null) return;
      p.answers[i] = Number(b.dataset.opt);
      if (p.answers[i] === p.questions[i].answer) addXp(10);
      if (Object.keys(p.answers).length === p.questions.length && !p.saved) {
        p.saved = true;
        const sc = Q.score(p.questions, p.answers);
        saveAttempt({ kind: "practice", topicKey: p.topicKey, correct: sc.correct, total: sc.total, percent: sc.percent });
        S.toast(`Дасгал дууслаа: ${sc.percent}%`);
      }
      const y = window.scrollY;
      renderChrome(S.load(), me());
      renderLesson();
      window.scrollTo(0, y);
    }));
  }

  function stUnit(topicKey) {
    if (!window.ST) return null;
    return window.ST.units.find((u) => u.topics.includes(topicKey)) || null;
  }

  function stCount(topicKey) {
    const u = stUnit(topicKey);
    return u ? u.count : 0;
  }

  // Жишээ горимд сонгох хариултуудыг харуулж, зөвийг ногооноор тодруулна.
  function exampleChoices(p) {
    if (!p.options || !p.options.length) return "";
    return `<div class="opts" style="margin-top:10px">${p.options.map((o) => `<button type="button" disabled class="opt ${o.letter === p.correct ? "correct" : ""}"><span class="key">${o.letter}</span><span>${esc(o.text)}${o.letter === p.correct ? " ✓" : ""}</span></button>`).join("")}</div>`;
  }

  // Бодолтын эхэнд зөв хариуг «C) текст» хэлбэрээр бичиж, давхардсан үсгийг хасна.
  function answerText(p) {
    const raw = String(p.answer || "");
    const opt = p.correct && p.options && p.options.find((o) => o.letter === p.correct);
    if (!opt) return esc(raw).replaceAll("\n", "<br>");
    const rest = raw.trim().replace(new RegExp("^" + p.correct + "(?![A-Za-zА-Яа-яЁёӨөҮү])[\\s.)]*"), "").replace(/^\((.*)\)$/s, "$1").trim();
    return `Зөв хариу: <b>${opt.letter}) ${esc(opt.text)}</b>${rest ? `<br>${esc(rest).replaceAll("\n", "<br>")}` : ""}`;
  }

  function stProblem(p, mode) {
    const picked = ui.st[p.id];
    const shown = mode === "example" || ui.stShow[p.id];
    const text = esc(p.text).replaceAll("\n", "<br>");
    const imgs = (p.images || []).map((src) => `<img src="${esc(src)}" alt="" style="max-width:100%;margin-top:8px">`).join("");
    const choices = mode === "example"
      ? exampleChoices(p)
      : p.options.length
        ? `<div class="opts" style="margin-top:10px">${p.options.map((o) => `<button type="button" class="opt ${picked === o.letter ? "picked" : ""}" data-st="${esc(p.id)}" data-stletter="${o.letter}"><span class="key">${o.letter}</span><span>${esc(o.text)}</span></button>`).join("")}</div><button type="button" class="btn btn-sm" data-stcheck="${esc(p.id)}" style="margin-top:10px">Шалгах</button>`
        : `<button type="button" class="btn btn-ghost btn-sm" data-stshow="${esc(p.id)}" style="margin-top:10px">Бодолт</button>`;
    const mark = shown && p.correct && mode !== "example" ? (picked === p.correct ? `<span class="pill pill-green">Зөв</span>` : `<span class="pill pill-red">Буруу. Зөв нь ${esc(p.correct)}</span>`) : "";
    const answer = shown ? `<div class="theory" style="margin-top:8px"><strong>Бодолт.</strong> ${answerText(p)}</div>` : "";
    return `<div class="material"><div class="actions" style="justify-content:space-between"><div class="item-title">${esc(p.title)}</div>${mark}</div><div style="margin-top:8px">${text}</div>${imgs}${choices}${answer}</div>`;
  }

  function stHtml(unit) {
    return unit.criteria.map((c, ci) => `
      <div class="card mb">
        <div class="card-head">Хэсэг ${ci + 1}</div>
        <div class="card-body">
          ${c.levels.map((lv) => `<div class="list-group">${esc(lv.name)} · ${lv.problems.length}</div>${lv.problems.map((p) => stProblem(p, "task")).join("")}`).join("")}
        </div>
      </div>`).join("");
  }

  function bindSt() {
    const unit = stUnit(ui.topicKey);
    if (!unit) return;
    const byId = {};
    unit.criteria.forEach((c) => c.levels.forEach((lv) => lv.problems.forEach((p) => { byId[p.id] = p; })));
    const keep = () => {
      const y = window.scrollY;
      renderLesson();
      window.scrollTo(0, y);
    };
    view.querySelectorAll("[data-stletter]").forEach((b) => b.addEventListener("click", () => { ui.st[b.dataset.st] = b.dataset.stletter; keep(); }));
    view.querySelectorAll("[data-stcheck]").forEach((b) => b.addEventListener("click", () => {
      const p = byId[b.dataset.stcheck];
      if (!p || !ui.st[p.id]) { S.toast("Хариултаа сонгоно уу"); return; }
      ui.stShow[p.id] = true;
      keep();
    }));
    view.querySelectorAll("[data-stshow]").forEach((b) => b.addEventListener("click", () => {
      ui.stShow[b.dataset.stshow] = !ui.stShow[b.dataset.stshow];
      keep();
    }));
  }

  function mpUnit(topicKey) {
    if (!window.MP) return null;
    return window.MP.units.find((u) => u.topics.includes(topicKey)) || null;
  }

  function mpCount(topicKey) {
    const u = mpUnit(topicKey);
    return u ? u.levels.reduce((n, lv) => n + lv.problems.length, 0) : 0;
  }

  function mpProblem(p) {
    const picked = ui.mp[p.id];
    const shown = ui.mpShow[p.id];
    const mark = shown ? (picked === p.correct ? `<span class="pill pill-green">Зөв</span>` : `<span class="pill pill-red">Буруу. Зөв нь ${esc(p.correct)}</span>`) : "";
    return `<div class="material" id="mp-${p.id}"><div class="actions" style="justify-content:space-between"><div class="item-title">${esc(p.text)}</div>${mark}</div>
      <div class="opts" style="margin-top:10px">${p.options.map((o) => `<button type="button" class="opt ${picked === o.letter ? "picked" : ""}" data-mp="${p.id}" data-mpletter="${o.letter}"><span class="key">${o.letter}</span><span>${esc(o.text)}</span></button>`).join("")}</div>
      <button type="button" class="btn btn-sm" data-mpcheck="${p.id}" style="margin-top:10px">Шалгах</button></div>`;
  }

  function bindMp() {
    const keep = () => {
      const y = window.scrollY;
      renderLesson();
      window.scrollTo(0, y);
    };
    view.querySelectorAll("[data-mplevel]").forEach((b) => b.addEventListener("click", () => { ui.mpLevel = b.dataset.mplevel; keep(); }));
    view.querySelectorAll("[data-mpletter]").forEach((b) => b.addEventListener("click", () => { ui.mp[b.dataset.mp] = b.dataset.mpletter; keep(); }));
    view.querySelectorAll("[data-mpcheck]").forEach((b) => b.addEventListener("click", () => {
      if (!ui.mp[b.dataset.mpcheck]) { S.toast("Хариултаа сонгоно уу"); return; }
      ui.mpShow[b.dataset.mpcheck] = true;
      keep();
    }));
  }

  /* ---------------- Tasks ---------------- */
  function ix1Problem(p, mode) {
    const picked = ui.ix1[p.n];
    const shown = mode === "example" || ui.ix1Show[p.n];
    const text = esc(p.text).replaceAll("\n", "<br>");
    const choices = mode === "example"
      ? exampleChoices(p)
      : p.options.length
        ? `<div class="opts" style="margin-top:10px">${p.options.map((o) => `<button type="button" class="opt ${picked === o.letter ? "picked" : ""}" data-ix="${p.n}" data-letter="${o.letter}"><span class="key">${o.letter}</span><span>${esc(o.text)}</span></button>`).join("")}</div><button type="button" class="btn btn-sm" data-check="${p.n}" style="margin-top:10px">Шалгах</button>`
        : `<button type="button" class="btn btn-ghost btn-sm" data-show="${p.n}" style="margin-top:10px">Бодолт</button>`;
    const mark = shown && p.correct && mode !== "example" ? (picked === p.correct ? `<span class="pill pill-green">Зөв</span>` : `<span class="pill pill-red">Буруу. Зөв нь ${esc(p.correct)}</span>`) : "";
    const answer = shown ? `<div class="theory" style="margin-top:8px"><strong>Бодолт.</strong> ${answerText(p)}${p.wrong ? `<div class="hint" style="margin-top:6px">Анхаарах алдаа: ${esc(p.wrong)}</div>` : ""}</div>` : "";
    return `<div class="material" id="ix-${p.n}"><div class="actions" style="justify-content:space-between"><div class="item-title">${p.n}. ${text}</div>${mark}</div>${choices}${answer}</div>`;
  }

  function ix1Html(mode) {
    const bank = window.IX1;
    if (!bank) return "";
    return bank.criteria.map((c) => `
      <div class="card mb">
        <div class="card-head">${esc(c.name)}</div>
        <div class="card-body">
          ${c.outcome ? `<p class="hint" style="margin-top:0">${esc(c.outcome)}</p>` : ""}
          ${c.levels.map((lv) => `<div class="list-group">${esc(lv.name)}</div>${lv.note ? `<p class="hint">${esc(lv.note)}</p>` : ""}${lv.problems.map((p) => ix1Problem(p, mode)).join("")}`).join("")}
        </div>
      </div>`).join("");
  }

  function bindIx1() {
    const bank = window.IX1;
    if (!bank) return;
    const byN = {};
    bank.criteria.forEach((c) => c.levels.forEach((lv) => lv.problems.forEach((p) => { byN[p.n] = p; })));
    const keep = () => {
      const y = window.scrollY;
      if (currentView() === "lesson") renderLesson();
      else renderTasks();
      window.scrollTo(0, y);
    };
    view.querySelectorAll("[data-letter]").forEach((b) => b.addEventListener("click", () => {
      ui.ix1[b.dataset.ix] = b.dataset.letter;
      keep();
    }));
    view.querySelectorAll("[data-check]").forEach((b) => b.addEventListener("click", () => {
      const p = byN[b.dataset.check];
      if (!ui.ix1[p.n]) { S.toast("Хариултаа сонгоно уу"); return; }
      ui.ix1Show[p.n] = true;
      S.toast(ui.ix1[p.n] === p.correct ? "Зөв!" : "Буруу");
      keep();
    }));
    view.querySelectorAll("[data-show]").forEach((b) => b.addEventListener("click", () => {
      ui.ix1Show[b.dataset.show] = !ui.ix1Show[b.dataset.show];
      keep();
    }));
  }

  function renderTasks() {
    const data = S.load();
    const st = me(data);
    const task = ui.task ? data.assignments.find((a) => a.id === ui.task.id) : null;
    if (ui.task && !task) ui.task = null;
    if (task) return renderTaskRunner(data, st, task);

    const teacherMats = myMaterials(data, st);
    const matsCard = teacherMats.length
      ? `<div class="card mb"><div class="card-head">Багшийн нийтэлсэн материал</div><div class="card-body list">${teacherMats.map((m) => `<a class="item" href="/student/lesson?topic=${encodeURIComponent(m.topicKey)}"><div class="item-icon">📘</div><div class="item-main"><div class="item-title">${esc(m.title)}</div><div class="item-sub">${esc(B.unitName(m.topicKey))} · ${esc(B.topicTitle(m.topicKey))}</div></div></a>`).join("")}</div></div>`
      : "";
    if (!st.classId) {
      view.innerHTML = `
        <div class="view-head"><h1>${st.grade}-р ангийн даалгаврын сан</h1><p>Сэдэв дээр дарвал тухайн хичээлийн даалгавар нээгдэнэ. Тэнд Онол, Жишээ, Даалгавар гэж шилжинэ.</p></div>
        ${matsCard}
        <div class="card"><div class="card-body list">${B.contentUnits(st.grade).map((unit) => `<div class="list-group">${esc(unit.name)}</div>${unit.topics.map((t, i) => `<a class="item" href="/student/lesson?topic=${encodeURIComponent(t.key)}&tab=task"><div class="item-icon">${i + 1}</div><div class="item-main"><div class="item-title">${esc(B.niceTitle(t.title))}</div><div class="item-sub">${(stCount(t.key) || mpCount(t.key)) ? `${stCount(t.key) || mpCount(t.key)} даалгавар · ` : ""}${esc(t.level)}</div></div></a>`).join("")}`).join("")}</div></div>`;
      return;
    }
    const all = mySubjTasks(data, st);
    const pending = all.filter((a) => !mySubmission(data, st, a.id));
    const done = all.filter((a) => mySubmission(data, st, a.id));
    const row = (a) => {
      const sub = mySubmission(data, st, a.id);
      const due = S.dueLabel(a.due);
      return `<a class="item" href="/student/assignments?task=${encodeURIComponent(a.id)}"><div class="item-icon">${a.kind === "exam" ? "🧪" : "📝"}</div><div class="item-main"><div class="item-title">${esc(a.title)}</div><div class="item-sub">${a.kind === "exam" ? "Шалгалт" : "Даалгавар"} · ${a.questions.length} асуулт${a.minutes ? ` · ${a.minutes} минут` : ""}${a.topicKey ? ` · ${esc(B.topicTitle(a.topicKey))}` : ""}</div></div>${sub ? `<span class="pill ${S.scoreClass(sub.percent)}">${sub.percent}%</span>` : `<span class="pill ${due.urgent ? "pill-red" : "pill-blue"}">${due.label}</span>`}</a>`;
    };
    view.innerHTML = `
      ${otherTasksHtml(data, st)}${matsCard}
      <div class="grid grid-2">
        <div class="card"><div class="card-head">Хийх (${pending.length})</div><div class="card-body list">${pending.length ? pending.map(row).join("") : emptyBox("Хийх даалгавар алга", "Багш шинэ даалгавар илгээхэд энд гарна.")}</div></div>
        <div class="card"><div class="card-head">Илгээсэн (${done.length})</div><div class="card-body list">${done.length ? done.map(row).join("") : emptyBox("Илгээсэн даалгавар алга", "Даалгавраа хийж илгээхэд дүн нь энд гарна.")}</div></div>
      </div>`;
  }

  function renderTaskRunner(data, st, task) {
    const sub = mySubmission(data, st, task.id);
    const back = `<a class="btn btn-ghost btn-sm" id="back" href="/student/assignments">← Жагсаалт</a>`;
    if (sub) {
      // Түрүүлж дуусгасан хүүхэд хариуг дамжуулахгүйн тулд тоймыг дуусах өдөр өнгөрсний дараа л нээнэ.
      const open = !task.due || S.dueLabel(task.due).overdue;
      const [, dm, dd] = String(task.due || "").split("-").map(Number);
      view.innerHTML = `
        <div class="actions mb">${back}</div>
        <div class="card mb"><div class="result-hero"><div class="result-emoji">${sub.percent >= 80 ? "🏆" : sub.percent >= 50 ? "📈" : "💪"}</div><div class="result-score">${sub.percent}%</div><p><b>${esc(task.title)}</b> · ${sub.correct}/${sub.total} зөв · ${S.shortDate(sub.at)}${sub.timedOut ? " · Хугацаа дууссан" : ""}</p></div></div>
        ${open ? `<div class="card"><div class="card-head">Хариултын тойм</div><div class="card-body">${task.questions.map((q, i) => Q.questionCard(q, i, { picked: sub.answers[i] ?? null, reveal: true, total: task.questions.length })).join("")}</div></div>` : `<div class="card"><div class="card-head">Зөв хариу, бодолт</div><div class="card-body"><p>Дуусах өдөр: ${dm}-р сарын ${dd}. Дараагийн өдрөөс нь зөв хариу, бодолт энд нээгдэнэ.</p></div></div>`}`;
      return;
    }
    const t = ui.task;
    const answered = Object.keys(t.answers).length;
    const due = S.dueLabel(task.due);
    view.innerHTML = `
      <div class="actions mb">${back}</div>
      <div class="quiz-bar">
        <div><div class="item-title">${esc(task.title)}</div><div class="item-sub">${answered} / ${task.questions.length} хариулсан${due.overdue ? ` · <span style="color:var(--red)">${due.label}</span>` : ""}</div></div>
        <div class="actions">${task.minutes ? `<span class="timer" id="timer">--:--</span>` : ""}<button type="button" class="btn" id="submit">Илгээх</button></div>
      </div>
      <div id="qs">${task.questions.map((q, i) => Q.questionCard(q, i, { picked: t.answers[i] ?? null, total: task.questions.length })).join("")}</div>`;

    document.getElementById("back").addEventListener("click", (e) => {
      if (answered && !confirm("Хариултууд хадгалагдахгүй. Гарах уу?")) e.preventDefault();
    });
    view.querySelectorAll(".opt").forEach((b) => b.addEventListener("click", () => {
      t.answers[Number(b.dataset.q)] = Number(b.dataset.opt);
      const card = document.getElementById(`q-${b.dataset.q}`);
      card.querySelectorAll(".opt").forEach((o) => o.classList.toggle("picked", o === b));
      view.querySelector(".quiz-bar .item-sub").firstChild.textContent = `${Object.keys(t.answers).length} / ${task.questions.length} хариулсан`;
    }));
    const submit = (timedOut = false) => {
      const left = task.questions.length - Object.keys(t.answers).length;
      if (!timedOut && left > 0 && !confirm(`${left} асуултад хариулаагүй байна. Илгээх үү?`)) return;
      const sc = Q.score(task.questions, t.answers);
      S.update((d) => d.submissions.push({ id: S.uid("sub"), assignmentId: task.id, studentId: st.id, answers: t.answers, correct: sc.correct, total: sc.total, percent: sc.percent, timedOut, at: new Date().toISOString() }));
      addXp(sc.correct * 10);
      S.toast(timedOut ? `Хугацаа дууслаа. Дүн: ${sc.percent}%` : `Илгээлээ! Дүн: ${sc.percent}%`);
      if (cleanup) { cleanup(); cleanup = null; }
      renderChrome(S.load(), me());
      renderTasks();
      window.scrollTo(0, 0);
    };
    document.getElementById("submit").addEventListener("click", () => submit(false));
    if (task.minutes) {
      const endAt = t.started + task.minutes * 60000;
      const el = document.getElementById("timer");
      const tick = () => {
        const left = (endAt - Date.now()) / 1000;
        el.textContent = S.formatTimer(left);
        el.classList.toggle("low", left < 60);
        if (left <= 0) submit(true);
      };
      tick();
      const h = setInterval(tick, 500);
      cleanup = () => clearInterval(h);
    }
  }

  /* ---------------- Battle ---------------- */
  function renderBattle() {
    const st = me();
    const b = ui.battle;
    if (!b) return renderBattleSetup(st);
    if (b.phase === "duel") return renderDuel(st, b.room);
    if (b.phase === "end") return renderBattleEnd(st, b);
    return renderBattleRound(st, b);
  }

  function renderBattleSetup(st) {
    const data = S.load();
    const hist = data.attempts.filter((a) => a.studentId === st.id && a.kind === "battle");
    const wins = hist.filter((a) => a.win).length;
    const inClass = st.id !== GUEST && window.Sync.signedIn() && Boolean(st.classId);
    view.innerHTML = `
      <div class="duel-setup">
        <div class="card"><div class="card-head">👥 Найзуудтайгаа</div><div class="card-body">
          <p style="margin-top:0">Хүүхэд бүр өөрийн төхөөрөмж дээр ижил асуултад зэрэг хариулна. Зөв, хурдан хариулсан нь ялна.</p>
          <div id="duel-rooms"></div>
          <form id="duel-join" class="form duel-join" novalidate><label class="field">Найз эсвэл багшийн код<input name="code" inputmode="numeric" autocomplete="off" maxlength="4" placeholder="4 оронтой код"></label><button class="btn btn-grad" type="submit">Нэгдэх</button></form>
          <form id="duel-new" class="form" novalidate><fieldset class="duel-size"><legend>Эсвэл өөрөө үүсгэ. Хэдүүлээ тулалдах вэ?</legend>${[2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => `<label><input type="radio" name="size" value="${n}" ${n === 2 ? "checked" : ""}><span>${n}</span></label>`).join("")}</fieldset><label class="field">Сэдэв<select name="topicKey">${Q.topicOptions(st.grade, "", true, B)}</select></label><button class="btn btn-grad" type="submit">⚔️ Тулаан үүсгэх</button></form>
          <p class="duel-err" id="duel-err" role="alert"></p>
        </div></div>
        <div class="card"><div class="card-head">🤖 Роботтой</div><div class="card-body">
          <p style="margin-top:0">Интернэтгүй ч тоглож болно. ${BATTLE_COUNT} асуулт. Хариулмагц шууд дараагийнх руу орно.</p>
          <form id="battle-form" class="form" novalidate>
            <label class="field">Сэдэв<select name="topicKey">${Q.topicOptions(st.grade, "", true, B)}</select></label>
            <label class="field">Өрсөлдөгч<select name="bot"><option value="easy">${BOTS.easy.name} (хялбар)</option><option value="mid" selected>${BOTS.mid.name} (дунд)</option><option value="hard">${BOTS.hard.name} (хүнд)</option></select></label>
            <button class="btn btn-grad" type="submit">⚔️ Тулаан эхлүүлэх</button>
          </form>
          <p class="hint" style="margin-bottom:0">Миний Battle: ${hist.length} тоглолт, ${wins} ялалт. Ялалт +50 XP, оролцоо +15 XP.</p>
        </div></div>
      </div>`;
    bindDuelSetup(st, inClass);
    document.getElementById("battle-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const topicKey = String(f.get("topicKey") || "") || null;
      if (cleanup) { cleanup(); cleanup = null; }
      ui.battle = {
        phase: "round",
        topicKey,
        bot: String(f.get("bot")),
        questions: B.buildQuestions({ grade: st.grade, topicKey, count: BATTLE_COUNT }),
        i: 0,
        picks: [],
        me: 0,
        botScore: 0,
        myCorrect: 0,
        botCorrect: 0,
        round: null,
      };
      renderBattle();
    });
  }

  /* Найзтайгаа тулалдах: өрөө үүсгэх, нэгдэх. Тулаан өөрөө duel.js-д. */
  const duelQuestions = (bank, o) => bank.buildQuestions({ ...o, count: BATTLE_COUNT }).map(({ text, options, answer, level, topicKey, solution }) => ({ text, options, answer, level, topicKey, solution }));
  function bindDuelSetup(st, inClass) {
    let gone = false;
    let timer = null;
    let working = false;
    cleanup = () => { gone = true; clearTimeout(timer); };
    const err = (t) => { document.getElementById("duel-err").textContent = t; };
    const enterRoom = async (body) => {
      if (working) return;
      working = true;
      err("⏳ Холбогдож байна…");
      const r = await window.Duel.open(body, st.id);
      working = false;
      if (gone) return;
      if (r.error) { err(r.error); return; }
      openRoom(r.room);
    };
    document.getElementById("duel-new").addEventListener("submit", (e) => {
      e.preventDefault();
      const form = new FormData(e.currentTarget);
      const topicKey = String(form.get("topicKey") || "") || null;
      enterRoom({ do: "create", size: Number(form.get("size")), subject: subj(), grade: st.grade, topicKey, questions: duelQuestions(B, { grade: st.grade, topicKey }) });
    });
    document.getElementById("duel-join").addEventListener("submit", (e) => {
      e.preventDefault();
      const code = String(new FormData(e.currentTarget).get("code") || "").trim();
      if (!/^\d{4}$/.test(code)) { err("4 оронтой код бичээрэй."); return; }
      enterRoom({ do: "join", code });
    });
    const list = async () => {
      if (!document.hidden) {
        const r = await window.Duel.call({ do: "list" });
        if (gone) return;
        const box = document.getElementById("duel-rooms");
        const html = r.ok && r.body.rooms.length ? `<b>Ангийнхан чинь хүлээж байна:</b>${r.body.rooms.map((x) => `<button type="button" class="duel-room${x.whole ? " whole" : ""}" data-code="${esc(x.code)}"><span><b>${esc(x.name)}</b><small>${x.subject === "phys" ? "Физик" : "Математик"}, ${Number(x.grade)}-р анги${x.whole ? "" : ` · ${Number(x.size) || 2} хүүхэд`}</small></span><em>Нэгдэх</em></button>`).join("")}` : "";
        if (list.html !== html) {
          list.html = html;
          box.innerHTML = html;
          box.querySelectorAll("[data-code]").forEach((b) => b.addEventListener("click", () => enterRoom({ do: "join", code: b.dataset.code })));
        }
      }
      timer = setTimeout(list, 5000);
    };
    if (inClass) list();
    // Тулааны дундуур хуудас дахин ачаалагдсан бол үргэлжлүүлнэ
    window.Duel.resume(st.id).then((room) => { if (room && !gone && !working) openRoom(room); });
  }
  function openRoom(room) {
    if (cleanup) { cleanup(); cleanup = null; }
    ui.battle = { phase: "duel", room };
    renderBattle();
  }
  function renderDuel(st, room) {
    cleanup = window.Duel.mount(view, {
      room,
      name: st.id === GUEST ? "Чи" : st.name,
      initials: S.initials(st.name),
      inClass: st.id !== GUEST && Boolean(st.classId),
      onExit: () => { cleanup = null; ui.battle = null; renderBattle(); },
      onRoom: openRoom,
      make: (v) => ({ subject: v.subject, grade: v.grade, topicKey: v.topicKey, questions: duelQuestions(v.subject === "phys" ? window.PhysBank : window.MathBank, { grade: v.grade, topicKey: v.topicKey }) }),
      onEnd: (x) => {
        ui.battle.over = true;
        saveAttempt({ kind: "battle", subject: x.subject === "phys" ? "phys" : undefined, grade: x.grade, topicKey: x.topicKey, correct: x.right, total: x.total, percent: Math.round((x.right / x.total) * 100), win: x.win, score: x.score, botScore: x.foeScore });
        const xp = x.win ? 50 : 15;
        addXp(xp);
        renderChrome(S.load(), me());
        return xp;
      },
    });
  }

  function startRound(b) {
    const q = b.questions[b.i];
    const limit = limitOf(q);
    const bot = BOTS[b.bot];
    const botCorrect = Math.random() < bot.acc;
    const wrongs = q.options.map((_, i) => i).filter((i) => i !== q.answer);
    b.round = {
      limit,
      startedAt: Date.now(),
      myPick: null,
      myTime: null,
      botPick: botCorrect ? q.answer : wrongs[Math.floor(Math.random() * wrongs.length)],
      botAt: (limit * (0.25 + Math.random() * 0.6)) * 1000,
      botDone: false,
      revealed: false,
    };
  }

  function renderBattleRound(st, b) {
    if (!b.round) startRound(b);
    const q = b.questions[b.i];
    const r = b.round;
    const bot = BOTS[b.bot];
    const maxScore = b.questions.length * BATTLE_MAX;
    view.innerHTML = `
      <div class="card mb"><div class="card-body arena">
        <div class="fighter"><div class="avatar purple">${esc(S.initials(st.name))}</div><div class="item-title">${esc(st.name)}</div><div class="fighter-score">${b.me}</div><div class="hp"><span style="width:${(b.me / maxScore) * 100}%"></span></div><div class="item-sub" id="me-status">${r.myPick == null ? "Бодож байна…" : "Хариулсан"}</div></div>
        <div style="text-align:center"><div class="vs">VS</div><div class="item-sub">${b.i + 1} / ${b.questions.length}</div><div class="timer" id="btimer">${r.limit}</div></div>
        <div class="fighter"><div class="avatar" style="background:#0f172a">🤖</div><div class="item-title">${bot.name}</div><div class="fighter-score">${b.botScore}</div><div class="hp"><span style="width:${(b.botScore / maxScore) * 100}%"></span></div><div class="item-sub" id="bot-status">${r.botDone ? "Хариулсан" : "Бодож байна…"}</div></div>
      </div></div>
      <div id="bq">${Q.questionCard(q, b.i, { picked: r.myPick, reveal: r.revealed, total: b.questions.length, clickable: r.myPick == null })}</div>
      ${r.revealed ? `<p class="hint" style="text-align:center;margin-top:10px">Робот: ${r.botPick === q.answer ? "зөв" : "буруу"} хариулсан. Дараагийн асуулт руу шилжиж байна…</p>` : ""}
      <div class="actions no-print" style="justify-content:center;margin-top:14px"><button type="button" class="btn btn-ghost btn-sm" id="quit">Тулаанаас гарах</button></div>`;

    document.getElementById("quit").addEventListener("click", () => {
      if (!confirm("Тулаанаас гарах уу? Оноо тооцогдохгүй.")) return;
      if (cleanup) { cleanup(); cleanup = null; }
      ui.battle = null;
      renderBattle();
    });
    if (r.revealed) return;

    view.querySelectorAll(".opt").forEach((btn) => btn.addEventListener("click", () => {
      if (r.myPick != null) return;
      r.myPick = Number(btn.dataset.opt);
      r.myTime = (Date.now() - r.startedAt) / 1000;
      btn.classList.add("picked");
      view.querySelectorAll(".opt").forEach((o) => { o.disabled = true; });
      finishRound(); // роботыг хүлээлгэхгүй
    }));

    const finishRound = () => {
      if (r.revealed) return;
      r.revealed = true;
      if (cleanup) { cleanup(); cleanup = null; }
      b.picks[b.i] = r.myPick;
      r.botDone = true;
      if (r.myPick === q.answer) { b.me += battlePoints(q, r.myPick, r.myTime * 1000); b.myCorrect += 1; }
      if (r.botPick === q.answer) { b.botScore += battlePoints(q, r.botPick, r.botAt); b.botCorrect += 1; }
      renderBattleRound(st, b);
      const h = setTimeout(() => {
        b.i += 1;
        b.round = null;
        if (b.i >= b.questions.length) {
          b.phase = "end";
          finishBattle(st, b);
        }
        renderBattle();
      }, r.myPick === q.answer ? 1000 : 2200);
      cleanup = () => clearTimeout(h);
    };

    const el = document.getElementById("btimer");
    const tick = () => {
      const elapsed = Date.now() - r.startedAt;
      const left = r.limit - elapsed / 1000;
      el.textContent = Math.max(0, Math.ceil(left));
      el.classList.toggle("low", left < 4);
      if (!r.botDone && elapsed >= r.botAt) {
        r.botDone = true;
        const s = document.getElementById("bot-status");
        if (s) s.textContent = "Хариулсан";
      }
      if (left <= 0) finishRound();
    };
    tick();
    const h = setInterval(tick, 200);
    cleanup = () => clearInterval(h);
  }

  function finishBattle(st, b) {
    const win = b.me > b.botScore;
    const draw = b.me === b.botScore;
    b.result = win ? "win" : draw ? "draw" : "lose";
    const percent = Math.round((b.myCorrect / b.questions.length) * 100);
    saveAttempt({ kind: "battle", topicKey: b.topicKey, correct: b.myCorrect, total: b.questions.length, percent, win, score: b.me, botScore: b.botScore });
    addXp(win ? 50 : 15);
  }

  function renderBattleEnd(st, b) {
    const head = { win: ["🏆", "Ялалт!", "+50 XP"], draw: ["🤝", "Тэнцлээ", "+15 XP"], lose: ["💪", "Дараагийн удаа!", "+15 XP"] }[b.result];
    view.innerHTML = `
      <div class="card mb"><div class="result-hero"><div class="result-emoji">${head[0]}</div><div class="result-score">${head[1]}</div><p>${esc(st.name)} <b>${b.me}</b> : <b>${b.botScore}</b> ${BOTS[b.bot].name} · Зөв хариулт ${b.myCorrect}/${b.questions.length} · ${head[2]}</p></div></div>
      <div class="actions mb"><button type="button" class="btn btn-grad" id="rematch">🔄 Дахин тулалдах</button><button type="button" class="btn btn-ghost" id="setup">Тохиргоо солих</button></div>
      <div class="card"><div class="card-head">Асуултын тойм</div><div class="card-body">${b.questions.map((q, i) => Q.questionCard(q, i, { picked: b.picks[i] ?? null, reveal: true, total: b.questions.length })).join("")}</div></div>`;
    renderChrome(S.load(), me());
    document.getElementById("rematch").addEventListener("click", () => {
      ui.battle = { ...b, phase: "round", questions: B.buildQuestions({ grade: st.grade, topicKey: b.topicKey, count: BATTLE_COUNT }), i: 0, picks: [], me: 0, botScore: 0, myCorrect: 0, botCorrect: 0, round: null, result: null };
      renderBattle();
    });
    document.getElementById("setup").addEventListener("click", () => { ui.battle = null; renderBattle(); });
  }

  /* ---------------- Assessment ---------------- */
  function buildAssessment(grade) {
    const levels = [];
    ASSESS_LEVELS.forEach((l) => { for (let i = 0; i < l.count; i += 1) levels.push(l); });
    const grades = PLACEMENT_OFFSETS.map((off) => Math.max(6, grade - off));
    const seen = new Set();
    return levels.map((l, i) => {
      let q = null;
      for (let tries = 0; tries < 20 && !q; tries += 1) {
        const [cand] = B.buildQuestions({ grade: grades[i], count: 1, level: l.bank, bankFirst: Math.random() < 0.5 });
        if (cand && !seen.has(cand.text)) q = cand;
      }
      if (!q) [q] = B.buildQuestions({ grade: grades[i], count: 1 });
      seen.add(q.text);
      return { ...q, aLevel: l.key, points: l.points, gradeAsked: grades[i] };
    });
  }

  function placementGrade(enrolled, items, answers) {
    const by = {};
    items.forEach((q, i) => {
      if (answers[i] == null) return;
      const g = q.gradeAsked;
      by[g] ||= { c: 0, t: 0 };
      by[g].t += 1;
      if (answers[i] === q.answer) by[g].c += 1;
    });
    for (let g = enrolled; g >= 6; g -= 1) if (by[g] && by[g].t >= 2 && by[g].c / by[g].t >= 0.55) return g;
    for (let g = enrolled; g >= 6; g -= 1) if (by[g] && by[g].t >= 1 && by[g].c / by[g].t >= 0.4) return g;
    const gs = Object.keys(by).map(Number);
    return gs.length ? Math.min(...gs) : enrolled;
  }

  function headline(p) {
    if (p >= 80) return { emoji: "🏆", title: "Маш сайн!", message: "Энэ хичээлд чи сайн бэлэн байна. Дараагийн долоо хоногт бага багаар сонирхолтой даалгавар хийе." };
    if (p >= 50) return { emoji: "📈", title: "Сайн эхлэл!", message: "Зарим хэсэг сайн, заримыг дахин давтахад тохирно. «Хичээл» хэсгийн дасгалаар бэхжүүлээрэй." };
    return { emoji: "💪", title: "Хамтдаа сайжруулъя!", message: "Эхлээд хялбар сэдвээс эхэлнэ. Өдөр бүр 20 минут дасгал хийвэл аажмаар сайжирна." };
  }

  function gevalHome() {
    if (!window.GE) return "";
    return `<div class="card mb"><div class="card-head">${esc(window.GE.title)} · Математик · 9-р анги</div><div class="card-body">
      <p class="hint" style="margin-top:0">20 жишиг тест. Нэгийг нь сонгоод 18 асуултад хариул. Дуусаад <b>Шалгах</b> дээр дар.</p>
      <div class="actions" style="flex-wrap:wrap">${window.GE.variants.map((v) => `<button type="button" class="btn btn-sm" data-ge="${v.n}">Хувилбар ${v.n}</button>`).join("")}</div>
    </div></div>`;
  }

  function gevalTable(rows) {
    return `<table style="border-collapse:collapse;margin:8px 0">${rows.map((r) => `<tr>${r.map((c) => `<td style="border:1px solid #ddd;padding:4px 8px">${esc(c)}</td>`).join("")}</tr>`).join("")}</table>`;
  }

  function gevalStimulus(s) {
    if (!s) return "";
    const imgs = (s.images || []).map((src) => `<img src="${esc(src)}" alt="" style="max-width:100%;margin-top:8px">`).join("");
    const tables = (s.tables || []).map(gevalTable).join("");
    return `<div class="theory" style="margin-bottom:12px">${esc(s.text).replaceAll("\n", "<br>")}${imgs}${tables}</div>`;
  }

  function stimKey(s) {
    return s ? `${s.text}|${(s.images || []).join(",")}|${(s.tables || []).length}` : "";
  }

  function renderGeval(st) {
    const g = ui.geval;
    const variant = window.GE.variants.find((v) => v.n === g.variant);
    if (!variant) { ui.geval = null; return renderAssessment(); }
    const correct = variant.questions.filter((q, i) => g.answers[i] === q.answer).length;
    let prevStim = "";
    const body = variant.questions.map((q, i) => {
      const key = stimKey(q.stimulus);
      const stim = key && key !== prevStim ? gevalStimulus(q.stimulus) : "";
      prevStim = key || prevStim;
      const picked = g.answers[i];
      const opts = q.options.map((o, j) => {
        let cls = "opt";
        if (g.show) cls += j === q.answer ? " correct" : (j === picked ? " wrong" : "");
        else if (j === picked) cls += " picked";
        return `<button type="button" class="${cls}" data-gei="${i}" data-geo="${j}" ${g.show ? "disabled" : ""}><span class="key">${"ABCD"[j]}</span><span>${esc(o)}</span></button>`;
      }).join("");
      const imgs = (q.images || []).map((src) => `<img src="${esc(src)}" alt="" style="max-width:100%;margin-top:8px">`).join("");
      return `${stim}<div class="q" style="margin-bottom:16px"><div class="q-text"><b>${q.n}.</b> ${esc(q.text).replaceAll("\n", "<br>")}</div>${imgs}<div class="opts">${opts}</div></div>`;
    }).join("");
    view.innerHTML = `
      <div class="actions mb"><button type="button" class="btn btn-ghost btn-sm" id="ge-back">← Жишиг тестүүд</button>${g.show ? `<span class="pill ${S.scoreClass(Math.round(correct / 18 * 100))}">${correct}/18 зөв</span>` : ""}</div>
      <div class="card"><div class="card-head">Хувилбар ${variant.n} · 18 асуулт</div><div class="card-body">
        ${body}
        ${g.show ? "" : `<button type="button" class="btn btn-grad" id="ge-check">Шалгах</button>`}
      </div></div>`;
    document.getElementById("ge-back").addEventListener("click", () => { ui.geval = null; renderAssessment(); });
    const check = document.getElementById("ge-check");
    if (check) check.addEventListener("click", () => {
      g.show = true;
      if (!g.saved) {
        g.saved = true;
        const percent = Math.round(correct / variant.questions.length * 100);
        saveAttempt({ kind: "geval", variant: variant.n, topicKey: null, correct, total: variant.questions.length, percent });
        addXp(20);
      }
      const y = window.scrollY;
      renderAssessment();
      window.scrollTo(0, y);
    });
    if (!g.show) {
      view.querySelectorAll("[data-geo]").forEach((b) => b.addEventListener("click", () => {
        g.answers[Number(b.dataset.gei)] = Number(b.dataset.geo);
        const y = window.scrollY;
        renderAssessment();
        window.scrollTo(0, y);
      }));
    }
  }

  function nunitHome() {
    if (!window.NU) return "";
    return `<div class="card mb"><div class="card-head">${esc(window.NU.title)} · 9-р анги · 40 минут</div><div class="card-body">
      <p class="hint" style="margin-top:0">Нэгж бүр 4 хувилбар, 18 даалгавар, 20 оноо. 1–16 сонгох, 17–18 задгай.</p>
      ${window.NU.units.map((u) => `<div style="margin-bottom:10px"><div class="item-title">Нэгж ${u.n}. ${esc(u.name)}</div><div class="actions" style="flex-wrap:wrap;margin-top:6px">${u.variants.map((v) => `<button type="button" class="btn btn-sm" data-nu="${u.n}" data-nv="${v.v}">Хувилбар ${v.v}</button>`).join("")}</div></div>`).join("")}
    </div></div>`;
  }

  function renderNunit(st) {
    const g = ui.nunit;
    const unit = window.NU.units.find((u) => u.n === g.unit);
    const variant = unit && unit.variants.find((v) => v.v === g.variant);
    if (!variant) { ui.nunit = null; return renderAssessment(); }
    const choice = variant.questions.filter((q) => q.options.length);
    const correct = choice.filter((q) => g.answers[q.n] === q.answer).length;
    const body = variant.questions.map((q) => {
      const imgs = (q.images || []).map((src) => `<img src="${esc(src)}" alt="" style="max-width:100%;margin-top:8px">`).join("");
      if (!q.options.length) {
        const answer = g.show ? `<div class="theory" style="margin-top:8px"><strong>Бодолт.</strong> ${esc(q.answerText)}</div>` : "";
        return `<div class="q" style="margin-bottom:16px"><div class="q-text"><b>${q.n}.</b> ${esc(q.text).replaceAll("\n", "<br>")}</div>${imgs}${answer}</div>`;
      }
      const picked = g.answers[q.n];
      const opts = q.options.map((o, j) => {
        let cls = "opt";
        if (g.show) cls += j === q.answer ? " correct" : (j === picked ? " wrong" : "");
        else if (j === picked) cls += " picked";
        return `<button type="button" class="${cls}" data-nui="${q.n}" data-nuo="${j}" ${g.show ? "disabled" : ""}><span class="key">${"ABCD"[j]}</span><span>${esc(o)}</span></button>`;
      }).join("");
      return `<div class="q" style="margin-bottom:16px"><div class="q-text"><b>${q.n}.</b> ${esc(q.text)}</div>${imgs}<div class="opts">${opts}</div></div>`;
    }).join("");
    view.innerHTML = `
      <div class="actions mb"><button type="button" class="btn btn-ghost btn-sm" id="nu-back">← Нэгжийн үнэлгээ</button>${g.show ? `<span class="pill ${S.scoreClass(Math.round(correct / choice.length * 100))}">Сонгох ${correct}/${choice.length}</span>` : ""}</div>
      <div class="card"><div class="card-head">Нэгж ${unit.n}. ${esc(unit.name)} · Хувилбар ${variant.v}</div><div class="card-body">
        <p class="hint">40 минут · 18 даалгавар · 20 оноо. Задгай 2 даалгаврын бодолт шалгасны дараа гарна.</p>
        ${body}
        ${g.show ? "" : `<button type="button" class="btn btn-grad" id="nu-check">Шалгах</button>`}
      </div></div>`;
    document.getElementById("nu-back").addEventListener("click", () => { ui.nunit = null; renderAssessment(); });
    const check = document.getElementById("nu-check");
    if (check) check.addEventListener("click", () => {
      g.show = true;
      if (!g.saved) {
        g.saved = true;
        saveAttempt({ kind: "nunit", unit: unit.n, variant: variant.v, topicKey: null, correct, total: choice.length, percent: Math.round(correct / choice.length * 100) });
        addXp(20);
      }
      const y = window.scrollY;
      renderAssessment();
      window.scrollTo(0, y);
    });
    if (!g.show) {
      view.querySelectorAll("[data-nuo]").forEach((b) => b.addEventListener("click", () => {
        g.answers[Number(b.dataset.nui)] = Number(b.dataset.nuo);
        const y = window.scrollY;
        renderAssessment();
        window.scrollTo(0, y);
      }));
    }
  }

  function renderAssessment() {
    const data = S.load();
    const st = me(data);
    if (ui.geval) return renderGeval(st);
    if (ui.nunit) return renderNunit(st);
    const a = ui.assess;
    if (!a) {
      const last = data.attempts.filter((x) => x.studentId === st.id && x.kind === "assessment" && (x.subject || "math") === subj()).sort((x, y) => new Date(y.at) - new Date(x.at))[0];
      view.innerHTML = `
        ${Number(st.grade) === 9 && subj() === "math" ? gevalHome() + nunitHome() : ""}
        <div class="grid grid-2-1">
          <div class="card"><div class="card-head">🎯 Оношлогоо</div><div class="card-body">
            <p style="margin-top:0">${SUBJ_OF[subj()]} түвшнээ тогтоох шалгалт. ${st.grade}-р анги болон түүнээс доош ангиудын сэдвээс асуулт гарна (6-р ангиас доош бууруулахгүй).</p>
            <ul class="objectives">
              <li><b>15 асуулт</b>, нийт <b>${ASSESS_MINUTES} минут</b>. Хугацаа дуусахад автоматаар дуусна.</li>
              <li>Мэдлэг 2 · Ойлголт 3 · Чадвар 6 · Хэрэглээ 4 асуулт.</li>
              <li>Оноо: мэдлэг, ойлголт 6, чадвар, хэрэглээ 7 — нийт 100 оноо.</li>
              <li>Дуусгасны дараа түвшин бүрийн гүйцэтгэл, тохирох анги, зөвлөмж гарна. +30 XP.</li>
            </ul>
            <button type="button" class="btn btn-grad" id="begin" style="margin-top:12px">Сорил эхлэх</button>
          </div></div>
          <div class="card"><div class="card-head">Сүүлийн дүн</div><div class="card-body">${last ? `<div class="metric-value">${last.percent}%</div><div class="metric-label">${last.placement}-р ангийн түвшин · ${S.shortDate(last.at)}</div>` : emptyBox("Оношлогоо өгөөгүй", "Эхний оношлогоогоо өгөөд түвшнээ мэдээрэй.")}</div></div>
        </div>`;
      document.getElementById("begin").addEventListener("click", () => {
        ui.assess = { items: buildAssessment(st.grade), answers: {}, i: 0, startedAt: Date.now(), done: false };
        renderAssessment();
      });
      view.querySelectorAll("[data-ge]").forEach((b) => b.addEventListener("click", () => {
        ui.geval = { variant: Number(b.dataset.ge), answers: {}, show: false, saved: false };
        renderAssessment();
      }));
      view.querySelectorAll("[data-nv]").forEach((b) => b.addEventListener("click", () => {
        ui.nunit = { unit: Number(b.dataset.nu), variant: Number(b.dataset.nv), answers: {}, show: false, saved: false };
        renderAssessment();
      }));
      return;
    }
    if (a.done) return renderAssessmentResult(st, a);

    const q = a.items[a.i];
    const answered = Object.keys(a.answers).length;
    view.innerHTML = `
      <div class="quiz-bar">
        <div><div class="item-title">Оношлогоо · ${a.i + 1} / ${a.items.length}</div><div class="progress-dots" style="margin-top:6px">${a.items.map((_, i) => `<span class="${a.answers[i] != null ? "done" : ""} ${i === a.i ? "now" : ""}"></span>`).join("")}</div></div>
        <div class="actions"><span class="timer" id="atimer">--:--</span><button type="button" class="btn" id="finish">Дуусгах</button></div>
      </div>
      <div class="card"><div class="card-body">
        <div class="q-head" style="margin-bottom:6px"><span class="pill pill-purple">${esc(ASSESS_LEVELS.find((l) => l.key === q.aLevel).label)} · ${q.points} оноо</span><span>${q.gradeAsked}-р ангийн сэдэв</span></div>
        ${Q.questionCard(q, a.i, { picked: a.answers[a.i] ?? null, showMeta: false })}
        <div class="actions" style="justify-content:space-between;margin-top:14px">
          <button type="button" class="btn btn-ghost" id="prev" ${a.i === 0 ? "disabled" : ""}>← Өмнөх</button>
          <span class="hint">${answered} / ${a.items.length} хариулсан</span>
          ${a.i < a.items.length - 1 ? `<button type="button" class="btn" id="next">Дараах →</button>` : `<button type="button" class="btn btn-grad" id="finish2">Дуусгах</button>`}
        </div>
      </div></div>`;

    view.querySelectorAll(".opt").forEach((b) => b.addEventListener("click", () => {
      a.answers[a.i] = Number(b.dataset.opt);
      if (a.i < a.items.length - 1) a.i += 1;
      if (cleanup) { cleanup(); cleanup = null; }
      renderAssessment();
    }));
    const go = (d) => () => { a.i += d; if (cleanup) { cleanup(); cleanup = null; } renderAssessment(); };
    document.getElementById("prev").addEventListener("click", go(-1));
    const next = document.getElementById("next");
    if (next) next.addEventListener("click", go(1));
    const finish = (timedOut = false) => {
      const left = a.items.length - Object.keys(a.answers).length;
      if (!timedOut && left > 0 && !confirm(`${left} асуултад хариулаагүй байна. Дуусгах уу?`)) return;
      if (cleanup) { cleanup(); cleanup = null; }
      completeAssessment(st, a, timedOut);
      renderAssessment();
    };
    document.getElementById("finish").addEventListener("click", () => finish(false));
    const f2 = document.getElementById("finish2");
    if (f2) f2.addEventListener("click", () => finish(false));
    const endAt = a.startedAt + ASSESS_MINUTES * 60000;
    const el = document.getElementById("atimer");
    const tick = () => {
      const left = (endAt - Date.now()) / 1000;
      el.textContent = S.formatTimer(left);
      el.classList.toggle("low", left < 120);
      if (left <= 0) finish(true);
    };
    tick();
    const h = setInterval(tick, 500);
    cleanup = () => clearInterval(h);
  }

  function completeAssessment(st, a, timedOut) {
    let points = 0;
    const stats = {};
    ASSESS_LEVELS.forEach((l) => { stats[l.key] = { c: 0, t: 0 }; });
    a.items.forEach((q, i) => {
      stats[q.aLevel].t += 1;
      if (a.answers[i] === q.answer) { points += q.points; stats[q.aLevel].c += 1; }
    });
    const placement = placementGrade(st.grade, a.items, a.answers);
    const correct = a.items.filter((q, i) => a.answers[i] === q.answer).length;
    a.done = true;
    a.result = { percent: points, points, stats, placement, correct, timedOut, answeredCount: Object.keys(a.answers).length };
    saveAttempt({ kind: "assessment", topicKey: null, correct, total: a.items.length, percent: points, placement, levelStats: stats });
    addXp(30);
  }

  function renderAssessmentResult(st, a) {
    const r = a.result;
    const h = headline(r.percent);
    const weak = [];
    const strong = [];
    ASSESS_LEVELS.forEach((l) => {
      const s = r.stats[l.key];
      if (!s.t) return;
      const p = Math.round((s.c / s.t) * 100);
      if (p >= 75) strong.push(l.label.toLocaleLowerCase("mn"));
      else if (p < 55) weak.push(l.label.toLocaleLowerCase("mn"));
    });
    const lines = [h.message];
    if (r.placement < st.grade) lines.push(`Чи одоо ${r.placement}-р ангийн ${subj() === "phys" ? "физикээс" : "математикаас"} эхлэн давтахад тохирно.`);
    else lines.push(`Чи ${r.placement}-р ангийн түвшинд тохирно.`);
    if (weak.length) lines.push(`Илүү сайн болгох: ${weak.join(", ")}.`);
    if (strong.length) lines.push(`Чи сайн хийсэн: ${strong.join(", ")}.`);
    if (r.timedOut) lines.push("Цаг дууссан ч хариулсан асуултууд тооцогдсон.");
    else if (r.answeredCount < a.items.length) lines.push("Чи зарим асуултыг алгассан — дараа удаа бүгдэд нь хариулж үзээрэй.");

    view.innerHTML = `
      <div class="card mb"><div class="result-hero"><div class="result-emoji">${h.emoji}</div><div class="result-score">${r.percent}%</div><h2 style="font-size:20px">${h.title}</h2><p>${r.correct}/${a.items.length} зөв · ${r.points}/100 оноо · Тохирох түвшин: <b>${r.placement}-р анги</b></p></div></div>
      <div class="grid grid-2 mb">
        <div class="card"><div class="card-head">Түвшин бүрийн гүйцэтгэл</div><div class="card-body">${ASSESS_LEVELS.map((l) => {
          const s = r.stats[l.key];
          const p = s.t ? Math.round((s.c / s.t) * 100) : 0;
          return `<div style="margin-bottom:12px"><div class="actions" style="justify-content:space-between;font-size:13px;font-weight:700"><span>${l.label}</span><span>${s.c}/${s.t} · ${p}%</span></div><div class="meter"><span style="width:${p}%;background:${p >= 75 ? "var(--green)" : p >= 55 ? "var(--amber)" : "var(--red)"}"></span></div></div>`;
        }).join("")}</div></div>
        <div class="card"><div class="card-head">Зөвлөмж</div><div class="card-body"><p class="pre" style="margin:0">${esc(lines.join("\n\n"))}</p><div class="actions" style="margin-top:14px"><a class="btn btn-sm" href="/student/lesson">📚 Хичээл рүү</a><button type="button" class="btn btn-ghost btn-sm" id="again">🔄 Дахин өгөх</button></div></div></div>
      </div>
      <div class="card"><div class="card-head">Хариултын тойм</div><div class="card-body">${a.items.map((q, i) => Q.questionCard(q, i, { picked: a.answers[i] ?? null, reveal: true, total: a.items.length })).join("")}</div></div>`;
    renderChrome(S.load(), me());
    document.getElementById("again").addEventListener("click", () => { ui.assess = null; renderAssessment(); });
  }

  /* ---------------- Stats ---------------- */
  function renderStats() {
    const data = S.load();
    const st = me(data);
    const { mine, subs, avg } = myWork(data, st);
    const battles = mine.filter((a) => a.kind === "battle");
    const topics = B.topicsOf(st.grade);
    const topicRows = topics.map((t) => {
      const list = mine.filter((a) => a.kind === "practice" && a.topicKey === t.key);
      return { t, n: list.length, avg: S.avg(list.map((a) => a.percent)) };
    });
    const history = [
      ...subs.map((s) => {
        const as = data.assignments.find((x) => x.id === s.assignmentId);
        return { at: s.at, type: as && as.kind === "exam" ? "Шалгалт" : "Даалгавар", title: as ? as.title : "(устгагдсан)", score: `${s.percent}%`, cls: S.scoreClass(s.percent) };
      }),
      ...mine.map((a) => ({
        at: a.at,
        type: { practice: "Дасгал", battle: "Battle", assessment: "Оношлогоо", geval: "Жишиг тест", nunit: "Нэгжийн үнэлгээ", read: "Уншаад ойлгоё", daily: "Өнөөдрийн сорил" }[a.kind] || a.kind,
        title: a.kind === "read" ? (window.ReadBank.byId(a.topicKey) || {}).title || "Эх" : a.kind === "daily" ? "2 бодлого" : a.kind === "nunit" ? `Нэгж ${a.unit} · Хувилбар ${a.variant}` : a.kind === "geval" ? `Хувилбар ${a.variant}` : a.kind === "assessment" ? `${a.placement}-р ангийн түвшин` : a.topicKey ? B.topicTitle(a.topicKey) : "Холимог сэдэв",
        score: a.kind === "battle" ? `${a.win ? "Ялалт" : "Ялагдал"} · ${a.correct} / ${a.total}` : `${a.percent}%`,
        cls: a.kind === "battle" ? (a.win ? "pill-green" : "pill-muted") : S.scoreClass(a.percent),
      })),
    ].sort((x, y) => new Date(y.at) - new Date(x.at));

    view.innerHTML = `
      <div class="grid grid-4 mb">
        <div class="card metric"><div class="metric-icon bg-blue">📈</div><div class="metric-value">${avg ?? "—"}${avg == null ? "" : "%"}</div><div class="metric-label">Дундаж дүн</div></div>
        <div class="card metric"><div class="metric-icon bg-green">📝</div><div class="metric-value">${subs.length}</div><div class="metric-label">Даалгавар, шалгалт</div></div>
        <div class="card metric"><div class="metric-icon bg-amber">✏️</div><div class="metric-value">${mine.filter((a) => a.kind === "practice").length}</div><div class="metric-label">Дасгал</div></div>
        <div class="card metric"><div class="metric-icon bg-purple">⚡</div><div class="metric-value">${battles.filter((b) => b.win).length} / ${battles.length}</div><div class="metric-label">Battle ялалт / тоглолт</div></div>
      </div>
      <div class="grid grid-1-2">
        <div class="card" style="align-self:start"><div class="card-head">Сэдвээр (дасгал)</div><div class="card-body">${topicRows.map((r) => `<div style="margin-bottom:12px"><div class="actions" style="justify-content:space-between;font-size:13px;font-weight:700"><span>${esc(B.niceTitle(r.t.title))}</span><span>${r.avg == null ? "—" : `${r.avg}%`}</span></div><div class="meter"><span style="width:${r.avg || 0}%"></span></div></div>`).join("")}</div></div>
        <div class="card"><div class="card-head">Түүх</div><div class="card-body" style="padding-top:4px">${history.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>Огноо</th><th>Төрөл</th><th>Агуулга</th><th>Дүн</th></tr></thead><tbody>${history.map((h) => `<tr><td>${S.shortDate(h.at)}</td><td>${h.type}</td><td>${esc(h.title)}</td><td><span class="pill ${h.cls}">${esc(h.score)}</span></td></tr>`).join("")}</tbody></table></div>` : emptyBox("Одоогоор дүн алга", "Дасгал, даалгавар хийхэд энд бүртгэгдэнэ.")}</div></div>
      </div>`;
  }

  /* ---------------- Router ---------------- */
  const RENDER = { home: renderHome, lesson: renderLesson, tasks: renderTasks, battle: renderBattle, assessment: renderAssessment, stats: renderStats, game: renderGame, read: renderRead };

  // Монгол хэл: уншаад ойлгоё. Эх бүрийг анх дуусгахад л XP өгнө.
  function renderRead() {
    const st = me();
    const past = (id) => S.load().attempts.filter((a) => a.studentId === st.id && a.kind === "read" && a.topicKey === id);
    cleanup = window.Reading.mount(view, {
      grade: st.grade,
      best: (id) => { const list = past(id); return list.length ? Math.max(...list.map((a) => a.percent)) : null; },
      onDone: (r) => {
        const xp = past(r.id).length ? 0 : r.correct * 5;
        saveAttempt({ kind: "read", subject: "mon", topicKey: r.id, correct: r.correct, total: r.total, percent: r.percent, levelStats: r.by });
        addXp(xp);
        renderChrome(S.load(), me());
        return xp;
      },
    });
  }

  // Тоглоом нь математикийнх: Физик рүү сольвол нүүр хуудас руу буцна
  function renderGame() {
    const phys = subj() === "phys";
    const st = me();
    const opts = { id: st.id, grade: st.grade, onXp: (n) => { addXp(n); renderChrome(S.load(), me()); } };
    const games = phys ? { eng: window.Eng } : { sur: window.Sur, ayan: window.Game };
    const pick = () => {
      if (cleanup) cleanup();
      cleanup = null;
      ui.game = null;
      const A = window.GameArt;
      const sum = (g) => `★ ${Object.values(g.stars(st.id, st.grade)).reduce((a, b) => a + b, 0)} / ${g.count(st.grade) * 3}`;
      const hero = phys ? ["eng", "Баавгай инженер", ["Баавгай", "инженер"], A.engBanner()] : ["sur", "Сур харваа", ["Сур", "харваа"], A.banner()];
      const card = (k, name) => `<button type="button" class="gh" data-game="${k}" aria-label="${name}">${A.covers[k]()}<i>${sum(games[k])}</i></button>`;
      const link = (k, name, href, note) => `<a class="gh" href="${href}" aria-label="${name}">${A.covers[k]()}<i>${note}</i></a>`;
      view.innerHTML = `<section class="gh-hero">${hero[3]}<div><h1 aria-label="${hero[1]}">${A.logo(hero[2])}</h1><button type="button" class="gh-go" data-game="${hero[0]}">Тоглох</button></div></section>
        <h2 class="gh-title">Бүх тоглоом</h2><div class="gh-list">${phys
          ? card("eng", "Баавгай инженер") + link("lab", "Физикийн лаборатори", "/fizlab", "Туршилт хий") + (B.topicsOf(st.grade).length ? link("battle", "Battle", "/student/battle", "Найзтайгаа") : "")
          : card("sur", "Сур харваа") + card("ayan", "Мазаалайн аян") + link("battle", "Battle", "/student/battle", "Найзтайгаа")}</div>`;
      view.querySelectorAll("[data-game]").forEach((b) => b.addEventListener("click", () => open(b.dataset.game)));
    };
    const open = (k) => {
      ui.game = k;
      view.innerHTML = '<button type="button" class="gp-back">← Бүх тоглоом</button><div></div>';
      view.firstElementChild.addEventListener("click", pick);
      cleanup = games[k].mount(view.lastElementChild, opts);
      window.scrollTo(0, 0);
    };
    if (games[ui.game]) open(ui.game); else pick();
  }

  function render() {
    if (cleanup) { cleanup(); cleanup = null; }
    const data = S.load();
    const st = me(data);
    if (!st) { showLogin(); return; }
    touch();
    document.getElementById("login").hidden = true;
    document.getElementById("shell").hidden = false;
    renderChrome(data, st);
    const v = currentView();
    document.body.classList.toggle("arcade", v === "game" || v === "home");
    if (subj() === "phys" && ["lesson", "battle", "assessment"].includes(v) && !B.topicsOf(st.grade).length) renderPhysSoon(st);
    else RENDER[v]();
    document.getElementById("shell").classList.remove("nav-open");
    // Тоглоомын хэсгээс «Өнөөдрийн сорил» руу ирвэл шууд түүн дээр зогсоно
    if (v === "home" && location.hash === "#daily" && !ui.toDaily) { ui.toDaily = true; document.getElementById("daily")?.scrollIntoView({ block: "center" }); }
  }

  // Физикийн лаборатори руу ороход сурагчийн анги шууд нээгдэж (fl_grade), нэр нь бичигдсэн байна (fl_name).
  const labName = (name) => {
    const old = mem.get("mta_labname");
    if (name) { mem.set("fl_name", JSON.stringify(name)); mem.set("mta_labname", name); return; }
    // Таблет дамжихад өмнөх сурагчийн нэр үлдэхгүй
    if (old && mem.get("fl_name") === JSON.stringify(old)) mem.set("fl_name", JSON.stringify(""));
    mem.set("mta_labname", null);
  };
  document.addEventListener("click", (e) => {
    const link = e.target.closest && e.target.closest('a[href="/fizlab"]');
    if (!link) return;
    const st = me();
    if (!st) return;
    mem.set("fl_grade", String(link.dataset.grade || st.grade));
    labName(st.id === GUEST ? "" : st.name);
  });

  // Лабораторийн дүн энэ төхөөрөмж дээр үлдсэн байвал (интернэт тасарсан ч) нэвтэрсэн сурагчийн нэр дээр илгээнэ.
  async function sendLabs() {
    const st = me();
    if (!st || st.id === GUEST || !window.Sync.signedIn()) return;
    const read = (k) => { try { const v = JSON.parse(mem.get(k) || "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };
    const keyOf = (r) => `${st.id}|${r.lab}|${r.ts}`;
    const sent = read("mta_labsent");
    const rows = read("fl_results").filter((r) => r && r.name === st.name && r.ts && !sent.includes(keyOf(r))).slice(-100);
    if (!rows.length) return;
    const res = await window.Sync.call("/api/labs", { rows: rows.map((r) => ({ n: r.name, l: r.lab, s: r.score, m: r.max, lv: r.level, t: r.mins, d: r.ts, g: r.g || 0 })) });
    if (res.ok) mem.set("mta_labsent", JSON.stringify([...read("mta_labsent"), ...rows.map(keyOf)].slice(-500)));
  }
  window.addEventListener("online", sendLabs);
  window.addEventListener("pageshow", (e) => { if (e.persisted) sendLabs(); });

  function renderPhysSoon(st) {
    view.innerHTML = `<div class="card"><div class="card-body">${emptyBox(`${st.grade}-р ангийн физикийн хичээл удахгүй нэмэгдэнэ`, "Энэ хооронд физикийн лабораторид туршилт хийгээрэй.", '<a class="btn btn-grad" href="/fizlab">🔬 Физик лаборатори нээх</a>')}</div></div>`;
  }

  function busy() {
    return window.Reading.busy() || (ui.task && currentView() === "tasks") || (ui.battle && (ui.battle.phase === "round" || (ui.battle.phase === "duel" && !ui.battle.over))) || (ui.assess && !ui.assess.done);
  }

  function logout() {
    if (busy() && !confirm("Явцтай ажил хадгалагдахгүй. Гарах уу?")) return;
    labName("");
    window.Sync.logout();
    mem.set("mta_grade", null);
    location.assign("/student/dashboard");
  }

  async function start() {
    if (leaveHash()) return;
    applyPageQuery();
    const wantedTask = ui.task;
    const hasTask = () => !wantedTask || S.load().assignments.some((a) => a.id === wantedTask.id);
    let shown = false;
    let before = "";
    let asking = false;
    const show = () => { if (shown) return; shown = true; render(); before = JSON.stringify(S.load()); };

    // Багш кодыг нь сольсон бол дахин нэвтрэхийг хүснэ. Хийсэн ажил нь хадгалагдсан байгаа.
    window.Sync.onSignedOut = () => { login.error = "Дахин нэвтэрнэ үү."; shown = true; asking = false; if (cleanup) { cleanup(); cleanup = null; } showLogin(); };
    window.Sync.start(() => {
      sendLabs();
      if (asking) return;
      if (!shown) { show(); return; }
      if (loginShown()) return;
      if (JSON.stringify(S.load()) === before) return;
      const st = me();
      if (!st) { render(); return; }
      renderChrome(S.load(), st);
      const v = currentView();
      const openTask = wantedTask && !ui.task && v === "tasks" && hasTask();
      // Хүүхэд дасгал, тулаан, шалгалт хийж байвал дэлгэцийг нь хөдөлгөхгүй.
      if (!openTask && (v === "read" || busy() || ui.practice || ui.battle || ui.assess || ui.geval || ui.nunit)) return;
      if (openTask) ui.task = wantedTask;
      const y = window.scrollY;
      render();
      window.scrollTo(0, y);
    });

    // Төхөөрөмж дээр хуулбар байвал шууд, байхгүй бол (анх удаа) үүлийг 4 секунд хүлээгээд харуулна.
    const st0 = me();
    if (st0 && st0.id !== GUEST && Date.now() - Number(mem.get("mta_seen") || 0) > IDLE_MS) {
      asking = true;
      renderStillYou(st0, () => { asking = false; show(); });
      return;
    }
    if (!st0 || hasTask()) { show(); return; }
    document.getElementById("login").hidden = false;
    document.getElementById("login").innerHTML = loginFrame('<p class="lg-wait">Хичээлийг ачаалж байна…</p>');
    setTimeout(show, 4000);
  }

  document.getElementById("menu-btn").addEventListener("click", () => document.getElementById("shell").classList.toggle("nav-open"));
  document.getElementById("logout").addEventListener("click", logout);
  S.onExternalChange(() => {
    const st = me();
    if (!st || loginShown()) { if (!st && !loginShown()) render(); return; }
    renderChrome(S.load(), st);
    if (!busy() && ["home", "tasks", "lesson", "stats"].includes(currentView()) && !ui.practice) render();
  });

  window.Offline.wantImages = () => { const st = me(); return Boolean(st) && Number(st.grade) === 9; };
  start();
})();
