// Төхөөрөмж ба серверийн өгөгдлийг тулгах хэсэг (сурагч, багшийн хуудас хоёуланд).
// 1) Төхөөрөмжийн хуулбар шууд харагдана, серверийнх ардаа орж ирнэ.
// 2) Зөвхөн ӨӨРЧЛӨЛТӨӨ илгээнэ. Илгээгдээгүй нь дараалалд хадгалагдаж, интернэт ирэхэд явна.
// 3) Зочны (id = "guest") дүн хаашаа ч явахгүй.
(function () {
  const TEACHER = location.pathname.startsWith("/teacher");
  const TOKEN_KEY = TEACHER ? "mta_teacher" : "mta_token";
  const BASE_KEY = TEACHER ? "mta_tbase" : "mta_base"; // серверээс хамгийн сүүлд ирсэн хувилбар
  const QUEUE_KEY = "mta_queue"; // илгээх өөрчлөлтүүд: { op, who, token, diff }
  const GUEST = "guest";
  const S = window.Store;
  const Cloud = window.Cloud;
  const { LISTS, diff, apply } = window.MBAMerge;
  let synced = false;

  const get = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };
  const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const del = (k) => localStorage.removeItem(k);

  const token = () => get(TOKEN_KEY);
  const who = () => (TEACHER ? "teacher" : localStorage.getItem("mta_student"));
  function device() {
    let id = get("mta_device");
    if (!id) { id = S.uid("d"); set("mta_device", id); }
    return id;
  }

  const isGuestRow = (k, x) => (k === "students" ? x.id === GUEST : x.studentId === GUEST);
  const part = (d, guest) => {
    const out = { ...d };
    LISTS.forEach((k) => { out[k] = (Array.isArray(d[k]) ? d[k] : []).filter((x) => isGuestRow(k, x) === guest); });
    return out;
  };
  const shared = (d) => part(d, false);
  const withGuest = (d, local) => {
    const g = part(local, true);
    const out = { ...d };
    LISTS.forEach((k) => { out[k] = [...(d[k] || []), ...g[k]]; });
    return out;
  };
  const nothing = () => shared({});
  const pending = () => (token() && get(BASE_KEY) ? diff(get(BASE_KEY), shared(S.load())) : null);

  // Нэвтрээгүй төхөөрөмж дээр хэний ч мэдээлэл үлдэхгүй.
  function forget() {
    del(TOKEN_KEY);
    del(BASE_KEY);
    S.replace(withGuest(nothing(), S.load()));
  }
  if (!token()) forget();
  del("mta_unsynced");
  del("mta_sent");

  // Шинэ өөрчлөлтийг дараалалд оруулна.
  function enqueue() {
    const d = pending();
    if (!d) return;
    const now = shared(S.load());
    set(QUEUE_KEY, [...(get(QUEUE_KEY) || []), { op: S.uid("o"), who: who(), token: token(), diff: d }]);
    set(BASE_KEY, now);
  }
  const editQueue = (fn) => set(QUEUE_KEY, fn(get(QUEUE_KEY) || []));

  function accept(body) {
    const extra = get(BASE_KEY) ? pending() : null;
    const local = S.load();
    S.replace(withGuest(extra ? apply(body.state, extra) : body.state, local));
    set(BASE_KEY, shared(body.state));
    if (body.pins) window.Sync.pins = body.pins;
    if (body.codes) window.Sync.codes = body.codes;
    synced = true;
    if (window.Sync.onData) window.Sync.onData();
    return Boolean(extra);
  }

  // Амжилттай бол true
  async function syncOnce() {
    for (let round = 0; round < 5; round += 1) {
      enqueue();
      const mine = token();
      let last = null;
      for (const item of get(QUEUE_KEY) || []) {
        if (!item.token) continue; // эзэн нь дахин нэвтрэхийг хүлээнэ
        const r = await Cloud.call("/api/sync", { op: item.op, device: device(), diff: item.diff }, item.token);
        if (r.ok || r.status === 400) editQueue((q) => q.filter((x) => x.op !== item.op));
        else if (r.status === 401) editQueue((q) => q.map((x) => (x.op === item.op ? { ...x, token: null } : x)));
        else return false;
        if (r.ok && item.token === mine) last = r;
      }
      if (!last) last = await Cloud.call("/api/sync", {}, mine);
      if (token() !== mine) continue; // энэ хооронд өөр хүн нэвтэрсэн
      if (last.status === 401 && mine) {
        enqueue();
        forget();
        if (window.Sync.onSignedOut) window.Sync.onSignedOut();
        return true;
      }
      if (!last.ok) return false;
      if (!accept(last.body)) return true;
    }
    return true;
  }

  // Нэг төхөөрөмж дээр нэг л тулгалт зэрэг явна (олон цонх нээсэн ч).
  let chain = Promise.resolve();
  function sync() {
    const run = async () => { try { return await syncOnce(); } catch { return false; } };
    const locks = typeof navigator !== "undefined" && navigator.locks;
    chain = chain.then(() => (locks ? navigator.locks.request("mta-sync", run) : run()));
    return chain;
  }
  let timer = null;
  function later(ms) {
    if (timer) return;
    timer = setTimeout(async () => {
      timer = null;
      if (!(await sync())) later(20000);
    }, ms);
  }
  Cloud.push = () => { if (pending()) later(800); }; // Store.save бүрийн дараа дуудагдана
  window.addEventListener("online", () => later(500));

  window.Sync = {
    GUEST,
    pins: {},
    codes: {},
    onData: null,
    onSignedOut: null,
    now: sync,
    signedIn: () => Boolean(token()),
    isSynced: () => synced,
    waiting: () => Boolean(pending()) || (get(QUEUE_KEY) || []).some((x) => x.token),
    call: (path, body) => Cloud.call(path, body, token()),
    // Амжилттай бол null, үгүй бол алдааны тайлбар
    async login(body) {
      const r = await Cloud.call("/api/login", { role: TEACHER ? "teacher" : "student", ...body });
      if (!r.ok) {
        if (r.status === 403) return TEACHER ? "Нууц үг буруу байна." : "Код буруу байна. Дахин оролдоорой.";
        if (r.status === 429) return "Олон удаа буруу оруулсан байна. 15 минутын дараа дахин оролдоорой.";
        if (r.status === 503 && r.body.error === "setup") return "Сайтын тохиргоо дуусаагүй байна.";
        return "Интернэт холбогдохгүй байна. Дахин оролдоорой.";
      }
      const name = TEACHER ? "teacher" : body.id;
      forget();
      set(TOKEN_KEY, r.body.token);
      if (!TEACHER) localStorage.setItem("mta_student", name);
      editQueue((q) => q.map((x) => (x.who === name ? { ...x, token: r.body.token } : x)));
      accept(r.body);
      later(100);
      return null;
    },
    // Илгээгдээгүй дүн дараалалд үлдэж, дараа нь өөрөө явна.
    logout() {
      enqueue();
      forget();
      if (!TEACHER) localStorage.removeItem("mta_student");
    },
    start(onDone) {
      const attempt = async () => {
        if (await sync()) onDone();
        else setTimeout(attempt, 20000);
      };
      attempt();
    },
  };
})();
