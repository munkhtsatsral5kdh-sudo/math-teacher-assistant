// Сурагчийн хуудсыг үүлэн санг хүлээлгүй нээх.
// Эхлээд төхөөрөмжийн хуулбар харагдана. Үүлнээс өгөгдөл ирэх хүртэл юу ч илгээхгүй (хуучин хуулбар шинийг дарахаас сэргийлнэ).
// Энэ хооронд хийсэн ажлыг (дүн, XP, анги) тэмдэглэж аваад, үүлний шинэ өгөгдөл дээр нэмж илгээнэ.
(function () {
  const BASE_KEY = "mta_unsynced"; // илгээгээгүй ажил эхлэхийн өмнөх байдал
  const GRADE_KEY = "mta_grade"; // энэ төхөөрөмж дээр сонгосон анги
  const S = window.Store;
  const Cloud = window.Cloud;
  let synced = false;

  const get = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* сан дүүрсэн */ } };
  const del = (k) => { try { localStorage.removeItem(k); } catch { /* ignore */ } };

  if (Cloud && typeof Cloud.push === "function") {
    const push = Cloud.push.bind(Cloud);
    let last = 0;
    Cloud.push = async (data) => {
      if (!synced) return;
      const n = (last += 1);
      // Илгээж дуустал тэмдэглэгээг хадгална: хуудас солигдож тасалдвал дараа нь дахин илгээнэ.
      try { await push(data); if (n === last) del(BASE_KEY); } catch { /* интернэтгүй */ }
    };
  }

  const snapshot = (d) => ({
    attempts: (d.attempts || []).map((x) => x.id),
    submissions: (d.submissions || []).map((x) => x.id),
    students: Object.fromEntries((d.students || []).map((x) => [x.id, { xp: x.xp || 0, grade: x.grade, classId: x.classId || null }])),
  });

  // Store.update-ийн оронд: өөрчлөлтийн өмнөх байдлыг илгээж дуустал тэмдэглэж авна.
  function update(fn) {
    if (!get(BASE_KEY)) set(BASE_KEY, snapshot(S.load()));
    return S.update(fn);
  }

  // Үүлний өгөгдөл дээр илгээгээгүй ажлыг нэмнэ. Буцаах утга: { data, changed }
  function merge(remote, local, base, pickedGrade) {
    const data = { ...remote };
    ["classes", "students", "materials", "assignments", "submissions", "attempts"].forEach((k) => { data[k] = Array.isArray(remote[k]) ? [...remote[k]] : []; });
    data.students = data.students.map((s) => ({ ...s }));
    const byId = (id) => data.students.find((s) => s.id === id);
    const mine = local.students.find((s) => s.id === local.currentStudentId) || null;
    const fallback = byId(remote.currentStudentId) || data.students.find((s) => s.grade >= 6 && s.grade <= 9) || null;
    let changed = false;
    let added = null; // үүлэнд шинээр нэмсэн сурагч (XP нь аль хэдийн орсон)

    // Төхөөрөмжийн сурагч үүлэнд байхгүй бол (анх нээсэн үеийн түр сурагч) байгаа сурагчтай нь нэгтгэнэ.
    const target = (id) => byId(id) || fallback;
    if (mine) {
      if (!target(mine.id)) { data.students.push({ ...mine }); added = mine.id; changed = true; }
      data.currentStudentId = target(mine.id) ? target(mine.id).id : mine.id;
    }

    if (base) {
      ["attempts", "submissions"].forEach((k) => {
        const old = new Set(base[k] || []);
        const have = new Set(data[k].map((x) => x.id));
        local[k].forEach((x) => {
          if (old.has(x.id) || have.has(x.id)) return;
          const t = target(x.studentId);
          data[k].push(t ? { ...x, studentId: t.id } : x);
          changed = true;
        });
      });
      local.students.forEach((s) => {
        const was = (base.students || {})[s.id];
        const t = target(s.id);
        if (!t || (!byId(s.id) && s !== mine)) return;
        // XP ижил бол өмнөх илгээлт амжилттай очсон гэсэн үг, дахин нэмэхгүй.
        const sent = added === s.id || (was && (t.xp || 0) === (s.xp || 0));
        const gained = sent ? 0 : (s.xp || 0) - (was ? was.xp : 0);
        if (gained > 0) { t.xp = (t.xp || 0) + gained; changed = true; }
        if (was && s.grade !== was.grade && t.grade !== s.grade) { t.grade = s.grade; changed = true; }
        if (was && (s.classId || null) !== was.classId) { t.classId = s.classId; changed = true; }
      });
    }

    // Өөр төхөөрөмж дээр анги солиход энэ дэлгэцийн анги гэнэт солигдохгүй.
    const cur = byId(data.currentStudentId);
    if (cur && pickedGrade >= 6 && pickedGrade <= 9) cur.grade = pickedGrade;
    return { data, changed };
  }

  // Supabase-ийн код хуудсыг саатуулахгүй, ардаа татагдана. Үүлтэй холбогдохын өмнө түүнийг хүлээнэ.
  function libReady() {
    const tag = typeof document !== "undefined" && document.getElementById && document.getElementById("sb-lib");
    if (!tag || window.supabase) return Promise.resolve();
    return new Promise((done) => {
      tag.addEventListener("load", done);
      tag.addEventListener("error", done);
      setTimeout(done, 60000);
    });
  }

  async function pullOnce() {
    let remote = null;
    await libReady();
    try { remote = await Cloud.pull(); } catch { remote = null; }
    if (!remote || typeof remote !== "object") return false;
    const { data, changed } = merge(remote, S.load(), get(BASE_KEY), Number(get(GRADE_KEY)));
    S.replace(data);
    synced = true;
    if (changed) { set(BASE_KEY, snapshot(remote)); S.save(S.load()); } else del(BASE_KEY);
    return true;
  }

  window.Sync = {
    update,
    merge,
    isSynced: () => synced,
    pickGrade: (g) => set(GRADE_KEY, Number(g)),
    // Амжилттай болтол дахин оролдоно. onDone нь үүлний өгөгдөл орсны дараа нэг удаа дуудагдана.
    start(onDone) {
      if (!Cloud || typeof Cloud.pull !== "function") return;
      const attempt = async () => {
        if (await pullOnce()) onDone();
        else setTimeout(attempt, 20000);
      };
      attempt();
    },
  };
})();
