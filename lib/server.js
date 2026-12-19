// Сервер талын хамгаалалт. Өгөгдлийн санд зөвхөн энэ файл дамжиж хүрнэ.
import { createHash, createHmac, randomInt, timingSafeEqual } from "node:crypto";
import "../public/js/merge.js";

const { LISTS, apply } = globalThis.MBAMerge;

export class HttpError extends Error {
  constructor(status, code) { super(code); this.status = status; this.code = code; }
}

function env() {
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || "").trim();
  const password = (process.env.TEACHER_PASSWORD || "").trim();
  if (!url || !key || password.length < 8) throw new HttpError(503, "setup");
  return { url, key, password };
}

export async function rest(path, { method = "GET", body, prefer } = {}) {
  const { url, key } = env();
  const headers = { apikey: key, "content-type": "application/json" };
  if (key.startsWith("eyJ")) headers.authorization = `Bearer ${key}`;
  if (prefer) headers.prefer = prefer;
  const res = await fetch(`${url}/rest/v1/${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), cache: "no-store" });
  const text = await res.text();
  if (!res.ok) {
    console.error("supabase", method, path.split("?")[0], res.status, text.slice(0, 200));
    const err = new HttpError(res.status === 404 || res.status === 401 || res.status === 403 ? 503 : 502, res.status === 404 || res.status === 401 || res.status === 403 ? "setup" : "database");
    err.db = res.status;
    throw err;
  }
  return text ? JSON.parse(text) : null;
}
export const eq = (v) => `eq.${encodeURIComponent(v)}`;

/* ---------- Үндсэн өгөгдөл ---------- */
export async function readState() {
  const list = await rest("app_state?select=data,updated_at&id=eq.main");
  const row = list[0];
  return { data: apply((row && row.data) || {}, null), at: row ? row.updated_at : null };
}

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// change(data) шинэ өгөгдөл буцаана, өөрчлөхгүй бол null. Завсарт өөр хүн бичсэн бол дахин уншиж оролдоно.
async function changeState(change) {
  for (let i = 0; i < 25; i += 1) {
    const { data, at } = await readState();
    const next = change(data);
    if (!next) return data;
    const row = { data: next, updated_at: new Date().toISOString() };
    if (!at) {
      try { await rest("app_state", { method: "POST", body: { id: "main", ...row }, prefer: "return=minimal" }); return next; } catch (e) { if (e.db !== 409) throw e; }
    } else {
      const done = await rest(`app_state?id=eq.main&updated_at=${eq(at)}&select=id`, { method: "PATCH", body: row, prefer: "return=representation" });
      if (done.length === 1) return next;
    }
    await wait(20 + Math.random() * 60 * (i + 1));
  }
  throw new HttpError(503, "busy");
}

/* ---------- Нууц код ---------- */
const newPin = () => String(randomInt(1000, 10000));
async function pinOf(id) {
  const list = await rest(`app_pin?select=pin&student_id=${eq(id)}`);
  return list[0] ? list[0].pin : null;
}
async function allPins(data) {
  const read = async () => Object.fromEntries((await rest("app_pin?select=student_id,pin")).map((x) => [x.student_id, x.pin]));
  const pins = await read();
  const missing = data.students.filter((s) => s.classId && !Object.hasOwn(pins, s.id));
  if (!missing.length) return pins;
  await rest("app_pin", { method: "POST", body: missing.map((s) => ({ student_id: s.id, pin: newPin() })), prefer: "resolution=ignore-duplicates,return=minimal" });
  return read();
}
export async function resetPin(id) {
  const { data } = await readState();
  if (!data.students.some((s) => s.id === id)) throw new HttpError(404, "student");
  const old = await pinOf(id);
  let pin = newPin();
  while (pin === old) pin = newPin();
  await rest("app_pin", { method: "POST", body: { student_id: id, pin }, prefer: "resolution=merge-duplicates,return=minimal" });
  await clearTries(`s:${id}`);
  return pin;
}

/* ---------- Таахаас хамгаалах ---------- */
export async function takeTry(key, max, mins) {
  const n = await rest("rpc/take_try", { method: "POST", body: { k: key, mins } });
  if (n > max) throw new HttpError(429, "locked");
}
const clearTries = (key) => rest(`app_try?key=${eq(key)}`, { method: "DELETE", prefer: "return=minimal" });
export const ipKey = (req) => {
  const ip = req.headers.get("x-real-ip") || (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "local";
  return createHash("sha256").update(ip).digest("hex").slice(0, 16);
};
const equal = (a, b) => timingSafeEqual(createHash("sha256").update(String(a)).digest(), createHash("sha256").update(String(b)).digest());

/* ---------- Тасалбар (нэвтэрсний баталгаа) ---------- */
function sign(payload) {
  const { key, password } = env();
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const secret = payload.r === "t" ? `t:${key}:${password}` : `s:${key}`;
  return `${body}.${createHmac("sha256", secret).update(body).digest("base64url")}`;
}
const pinMark = (id, pin) => createHmac("sha256", `p:${env().key}`).update(`${id}:${pin}`).digest("base64url").slice(0, 16);

// null: зочин. Буруу эсвэл хугацаа дууссан бол 401.
export async function whoIs(req) {
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  let p = null;
  try { p = JSON.parse(Buffer.from(token.split(".")[0], "base64url").toString()); } catch { /* буруу */ }
  if (!p || typeof p !== "object" || !equal(sign(p), token) || !(p.e > Date.now())) throw new HttpError(401, "login");
  if (p.r === "t") return { role: "teacher" };
  const pin = await pinOf(p.s);
  if (!pin || !equal(pinMark(p.s, pin), p.p)) throw new HttpError(401, "login");
  return { role: "student", id: p.s };
}

export async function loginTeacher(req, password) {
  const key = `t:${ipKey(req)}`;
  await takeTry(key, 10, 15);
  if (!equal(password, env().password)) throw new HttpError(403, "wrong");
  await clearTries(key);
  return { token: sign({ r: "t", e: Date.now() + 12 * 3600e3 }), ...(await viewFor({ role: "teacher" }, (await readState()).data)) };
}

export async function loginStudent(code, id, pin) {
  const { data } = await readState();
  const st = data.students.find((s) => s.id === id);
  const cls = st && data.classes.find((c) => c.id === st.classId);
  if (!cls || classCode(cls.id) !== String(code)) throw new HttpError(403, "wrong");
  await takeTry(`s:${id}`, 8, 15);
  const real = await pinOf(id);
  if (!real || !equal(pin, real)) throw new HttpError(403, "wrong");
  await clearTries(`s:${id}`);
  return { token: sign({ r: "s", s: id, p: pinMark(id, real), e: Date.now() + 300 * 86400e3 }), ...(await viewFor({ role: "student", id }, data)) };
}

// Ангийн дугаараас тогтмол гарах 5 оронтой код
function classCode(id) {
  let h = 2166136261;
  for (const ch of String(id)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return String(10000 + (h % 90000));
}
export async function classByCode(req, code) {
  await takeTry(`c:${ipKey(req)}`, 200, 10);
  const { data } = await readState();
  const cls = data.classes.find((c) => classCode(c.id) === String(code));
  if (!cls) throw new HttpError(404, "class");
  return { name: cls.name, students: data.students.filter((s) => s.classId === cls.id).map((s) => ({ id: s.id, name: s.name })) };
}

/* ---------- Хэн юу харж болох вэ ---------- */
async function viewFor(who, data) {
  const base = { teacherName: data.teacherName, classes: [], students: [], materials: [], assignments: [], submissions: [], attempts: [] };
  if (!who) return { state: { ...base, materials: data.materials.filter((m) => !m.classId) } };
  if (who.role === "teacher") {
    LISTS.forEach((k) => { base[k] = data[k]; });
    return { state: base, pins: await allPins(data), codes: Object.fromEntries(data.classes.map((c) => [c.id, classCode(c.id)])) };
  }
  const st = data.students.find((s) => s.id === who.id);
  if (!st) throw new HttpError(401, "login");
  const inClass = (x) => Boolean(st.classId) && x.classId === st.classId;
  return {
    state: {
      ...base,
      classes: data.classes.filter((c) => c.id === st.classId),
      students: data.students.filter((s) => s.id === st.id || inClass(s)).map(({ id, name, grade, classId, xp }) => ({ id, name, grade, classId: classId || null, xp: xp || 0 })),
      materials: data.materials.filter((m) => !m.classId || inClass(m)),
      assignments: data.assignments.filter(inClass),
      submissions: data.submissions.filter((x) => x.studentId === st.id),
      attempts: data.attempts.filter((x) => x.studentId === st.id),
    },
  };
}

/* ---------- Сурагч зөвхөн өөрийнхөө дүнг нэмж чадна ---------- */
const text = (v, n = 80) => (typeof v === "string" ? v.replace(/[<>&"'`]/g, "").slice(0, n) : null);
const num = (v, lo, hi) => (Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Number(v))) : 0);
const when = (v) => { const t = new Date(v).getTime(); return new Date(Number.isFinite(t) ? Math.min(t, Date.now()) : Date.now()).toISOString(); };
function numbersOnly(v, depth = 0) {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (v && typeof v === "object" && depth < 3) return Object.fromEntries(Object.entries(v).slice(0, 20).map(([k, x]) => [text(k, 40), numbersOnly(x, depth + 1)]));
  return typeof v === "string" ? text(v, 40) : null;
}
function cleanAttempt(x, id) {
  const out = { id: text(x.id), studentId: id, grade: num(x.grade, 6, 9), at: when(x.at), kind: text(x.kind, 20), topicKey: text(x.topicKey), correct: num(x.correct, 0, 500), total: num(x.total, 0, 500), percent: num(x.percent, 0, 100) };
  if (x.subject === "phys" || x.subject === "mon") out.subject = x.subject;
  if (x.win !== undefined) out.win = Boolean(x.win);
  ["score", "botScore", "variant", "unit", "placement"].forEach((f) => { if (x[f] !== undefined && x[f] !== null) out[f] = typeof x[f] === "string" ? text(x[f], 20) : num(x[f], 0, 100000); });
  if (x.levelStats) out.levelStats = numbersOnly(x.levelStats);
  return out;
}
function cleanStudentDiff(d, id, data) {
  const st = data.students.find((s) => s.id === id);
  if (!st) throw new HttpError(401, "login");
  const add = (k) => (d.add && Array.isArray(d.add[k]) ? d.add[k] : []).filter((x) => x && typeof x === "object" && typeof x.id === "string").slice(0, 300);
  const done = new Set(data.submissions.filter((s) => s.studentId === id).map((s) => s.assignmentId));
  const submissions = add("submissions").filter((x) => {
    const ok = data.assignments.some((a) => a.id === x.assignmentId && a.classId === st.classId) && !done.has(x.assignmentId);
    if (ok) done.add(x.assignmentId);
    return ok && JSON.stringify(x.answers ?? null).length < 20000;
  }).map((x) => ({ id: text(x.id), assignmentId: x.assignmentId, studentId: id, answers: x.answers ?? null, correct: num(x.correct, 0, 500), total: num(x.total, 0, 500), percent: num(x.percent, 0, 100), timedOut: Boolean(x.timedOut), at: when(x.at) }));
  const xp = d.xp && typeof d.xp === "object" ? num(d.xp[id], 0, 20000) : 0;
  return { add: { attempts: add("attempts").map((x) => cleanAttempt(x, id)), submissions }, xp: { [id]: xp } };
}

// Өөрчлөлтийг нэг л удаа нэмээд (op давтагдвал алгасна) шинэ өгөгдлийг буцаана.
export async function syncState(who, { op, device, diff }) {
  if (!who || !diff) return viewFor(who, (await readState()).data);
  if (typeof op !== "string" || typeof device !== "string" || !op || op.length > 60 || !device || device.length > 60 || typeof diff !== "object") throw new HttpError(400, "bad");
  const slot = `${who.role === "teacher" ? "t" : who.id}|${device}`;
  const data = await changeState((cur) => {
    const ops = cur.ops && typeof cur.ops === "object" ? cur.ops : {};
    if (Object.hasOwn(ops, slot) && ops[slot].op === op) return null;
    const next = apply(cur, who.role === "teacher" ? diff : cleanStudentDiff(diff, who.id, cur));
    const recent = Object.entries(ops).filter(([k]) => k !== slot).sort((a, b) => b[1].t - a[1].t).slice(0, 400);
    next.ops = Object.fromEntries([...recent, [slot, { op, t: Date.now() }]]);
    return next;
  });
  return viewFor(who, data);
}

/* ---------- Физикийн лабораторийн дүн ---------- */
// fizlab хуудас дүнг "flr_<огноо>_<секунд>_<санамсаргүй>" мөр болгож нээлттэй нэмдэг, нэрийг сурагч өөрөө бичдэг.
// Нэвтэрсэн сурагчийн илгээсэн мөрөнд сурагчийн дугаар (sid) ба серверийн гарын үсэг (sig) нэмэгдэнэ.
const labSig = (x) => createHmac("sha256", `l:${env().key}`).update([x.sid, x.l, x.d, x.s, x.m].join("|")).digest("base64url").slice(0, 16);
const schoolYear = () => { const t = new Date(Date.now() + 8 * 3600e3); return Date.UTC(t.getUTCFullYear() - (t.getUTCMonth() < 8 ? 1 : 0), 8, 1) / 1000 - 8 * 3600; };
function cleanLab(x) {
  if (!x || typeof x !== "object" || typeof x.n !== "string" || !/^g[6-9]-[a-z0-9]{1,20}$/.test(x.l)) return null;
  const n = text(x.n.trim(), 60);
  const m = num(x.m, 0, 500);
  const d = Math.floor(num(x.d, 0, Date.now() / 1000 + 86400));
  if (!n || !m || d < schoolYear()) return null;
  return { n, l: x.l, s: num(x.s, 0, m), m, lv: text(x.lv, 5), t: num(x.t, 0, 600), d, g: num(x.g, 0, 20) };
}
export async function labResults(who) {
  if (!who || who.role !== "teacher") throw new HttpError(401, "login");
  const rows = [];
  for (let page = 0; page < 10; page += 1) {
    const list = await rest(`app_state?select=data&id=like.flr_*&order=id.desc&limit=1000&offset=${page * 1000}`);
    list.forEach(({ data }) => {
      const x = cleanLab(data);
      if (!x) return;
      if (typeof data.sid === "string" && equal(labSig({ ...x, sid: data.sid }), data.sig)) x.sid = data.sid;
      rows.push(x);
    });
    if (list.length < 1000) break;
  }
  return { rows };
}
export async function saveLabs(who, { rows }) {
  const list = (Array.isArray(rows) ? rows : []).slice(0, 100).map(cleanLab).filter(Boolean);
  const mark = createHash("sha256").update(who.id).digest("hex").slice(0, 10);
  const body = list.map((x) => {
    const row = { ...x, sid: who.id };
    const day = new Date((x.d + 8 * 3600) * 1000).toISOString().slice(0, 10).replaceAll("-", "");
    return { id: `flr_${day}_${x.d}_${mark}`, data: { ...row, sig: labSig(row) }, updated_at: new Date(x.d * 1000).toISOString() };
  });
  const unique = [...new Map(body.map((x) => [x.id, x])).values()];
  if (unique.length) await rest("app_state", { method: "POST", body: unique, prefer: "resolution=ignore-duplicates,return=minimal" });
  return { saved: unique.length };
}

export async function handle(req, fn) {
  const headers = { "cache-control": "no-store" };
  try {
    const raw = await req.text();
    if (raw.length > 3e6) throw new HttpError(400, "bad");
    let body;
    try { body = JSON.parse(raw || "{}"); } catch { throw new HttpError(400, "bad"); }
    if (!body || typeof body !== "object") throw new HttpError(400, "bad");
    return Response.json(await fn(body), { headers });
  } catch (e) {
    if (!(e instanceof HttpError)) console.error(e);
    return Response.json({ error: e.code && e.status ? e.code : "server" }, { status: e.status || 500, headers });
  }
}
