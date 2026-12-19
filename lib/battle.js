// Сурагчид хоорондоо тулалдах өрөө. app_state хүснэгтэд "bt_<код>" мөр болж хадгалагдана.
// Код 4 оронтой, хуучин мөрийг дахин ашигладаг тул мөрийн тоо өсөхгүй. Хөтөч энэ мөрийг шууд уншиж чадахгүй.
import { randomInt } from "node:crypto";
import "../public/js/battlecore.js";
import { eq, HttpError, ipKey, readState, rest, takeTry, wait, whoIs } from "./server.js";

const { COUNT, limitOf, points } = globalThis.MBABattle;
const OPEN_MS = 10 * 60e3; // хүлээх өрөө
const REUSE_MS = 30 * 60e3; // үүнээс хуучин өрөөний кодыг дахин ашиглана
const STALL_MS = 40e3; // ийм удаан хариу ирэхгүй бол холболт тасарсан гэж үзнэ
const START_MS = 5000;

const idOf = (code) => `bt_${code}`;
const age = (row) => Date.now() - new Date(row.updated_at).getTime();
async function read(code) {
  if (!/^\d{4}$/.test(String(code))) throw new HttpError(404, "battle");
  const list = await rest(`app_state?select=data,updated_at&id=${eq(idOf(code))}`);
  return list[0] || null;
}
async function write(code, at, data) {
  const done = await rest(`app_state?id=${eq(idOf(code))}&updated_at=${eq(at)}&select=id`, { method: "PATCH", body: { data, updated_at: new Date().toISOString() }, prefer: "return=representation" });
  return done.length === 1;
}
// fn(d) өөрчилсөн бол true буцаана. Завсарт нөгөө хүүхэд бичсэн бол дахин уншина.
async function change(code, fn) {
  for (let i = 0; i < 12; i += 1) {
    const row = await read(code);
    if (!row || age(row) > REUSE_MS) throw new HttpError(404, "battle");
    const d = row.data;
    if (!fn(d, row) || (await write(code, row.updated_at, d))) return d;
    await wait(20 + Math.random() * 50 * (i + 1));
  }
  throw new HttpError(503, "busy");
}

const str = (v, n) => { if (typeof v !== "string" || !v || v.length > n) throw new HttpError(400, "bad"); return v; };
const keyOf = (v) => { if (!/^[a-z0-9]{12,40}$/i.test(String(v))) throw new HttpError(400, "bad"); return String(v); };
function cleanQuestion(q) {
  if (!q || !Array.isArray(q.options) || q.options.length < 2 || q.options.length > 4) throw new HttpError(400, "bad");
  const answer = Number(q.answer);
  if (!Number.isInteger(answer) || answer < 0 || answer >= q.options.length) throw new HttpError(400, "bad");
  return { text: str(q.text, 600), options: q.options.map((o) => str(String(o), 200)), answer, level: [1, 2, 3].includes(q.level) ? q.level : 1, topicKey: str(q.topicKey, 20), solution: q.solution ? str(q.solution, 1500) : "" };
}
const player = (key, who) => ({ key, sid: who.sid, name: who.name, a: [], t: 0, left: false });
const total = (d, p) => p.a.reduce((n, [pick, ms], i) => n + points(d.q[i], pick, ms), 0);

// Тулаан дууссан эсэхийг зөвхөн энд шийднэ: хоёр дэлгэц дээр ижил дүн гарна.
function settle(d) {
  if (!d.at || d.end) return false;
  const done = (p) => p.a.length >= d.q.length;
  const now = Date.now();
  if (d.p.some((p) => p.left) || d.p.every(done)) { d.end = now; return true; }
  if (d.p.some(done)) {
    const slow = d.p.find((p) => !done(p));
    if (now - Math.max(slow.t, d.at) > STALL_MS) { slow.lost = true; d.end = now; return true; }
  }
  return false;
}
function viewOf(code, d, key, full) {
  const mine = d.p.find((p) => p.key === key);
  if (!mine) throw new HttpError(404, "battle");
  const foe = d.p.find((p) => p !== mine);
  const side = (p) => p && { name: p.name, n: p.a.length, right: p.a.filter(([pick], i) => pick === d.q[i].answer).length, score: total(d, p), left: p.left, lost: Boolean(p.lost) };
  return {
    code, status: d.st, now: Date.now(), at: d.at, end: d.end, next: d.next || null,
    subject: d.subject, grade: d.grade, topicKey: d.topicKey,
    me: { ...side(mine), answers: full ? mine.a : undefined }, foe: side(foe) || null,
    questions: full ? d.q : undefined,
  };
}

async function person(req) {
  const who = await whoIs(req);
  if (!who || who.role !== "student") return { sid: null, name: "Зочин", cls: null };
  const st = (await readState()).data.students.find((s) => s.id === who.id);
  if (!st) throw new HttpError(401, "login");
  return { sid: st.id, name: st.name, cls: st.classId || null };
}

async function create(who, b, key) {
  if (!Array.isArray(b.questions) || b.questions.length !== COUNT) throw new HttpError(400, "bad");
  const data = {
    st: "open", cls: who.cls, host: who.name, subject: b.subject === "phys" ? "phys" : "math",
    grade: [6, 7, 8, 9].includes(b.grade) ? b.grade : 6, topicKey: b.topicKey ? str(b.topicKey, 20) : null,
    q: b.questions.map(cleanQuestion), p: [player(key, who)], at: 0, end: 0, next: null,
  };
  for (let i = 0; i < 20; i += 1) {
    const code = String(randomInt(1000, 10000));
    const old = await read(code);
    if (old && age(old) < REUSE_MS) continue;
    if (old) { if (await write(code, old.updated_at, data)) return { code, data }; continue; }
    try {
      await rest("app_state", { method: "POST", body: { id: idOf(code), data, updated_at: new Date().toISOString() }, prefer: "return=minimal" });
      return { code, data };
    } catch (e) { if (e.db !== 409) throw e; }
  }
  throw new HttpError(503, "busy");
}
async function join(who, code, key) {
  const data = await change(code, (d, row) => {
    if (d.p.some((p) => p.key === key)) return false; // хариу нь замдаа алдагдаад дахин ирсэн
    if (d.st === "live") throw new HttpError(409, "full");
    if (d.st !== "open" || age(row) > OPEN_MS) throw new HttpError(404, "battle");
    d.p.push(player(key, who));
    d.st = "live";
    d.at = Date.now() + START_MS;
    return true;
  });
  return { code, data };
}

export async function battle(req, b) {
  if (b.do === "list") {
    const who = await person(req);
    if (!who.cls) return { rooms: [] };
    const since = new Date(Date.now() - OPEN_MS).toISOString();
    const list = await rest(`app_state?select=id,host:data->>host,subject:data->>subject,grade:data->>grade&id=like.bt_*&data->>st=eq.open&data->>cls=${eq(who.cls)}&updated_at=gt.${encodeURIComponent(since)}&order=updated_at.desc&limit=20`);
    return { rooms: list.map((r) => ({ code: r.id.slice(3), name: r.host, subject: r.subject, grade: Number(r.grade) })) };
  }
  const key = keyOf(b.key);
  if (b.do === "create" || b.do === "join") {
    await takeTry(`b:${ipKey(req)}`, 300, 10);
    const who = await person(req);
    let room;
    if (b.do === "join") room = await join(who, String(b.code), key);
    else if (!b.from) room = await create(who, b, key);
    else {
      // Дахин тулалдах: түрүүлж дарсан нь шинэ өрөө нээж, нөгөө нь түүнд нэгдэнэ
      const old = await read(b.from);
      if (!old || !old.data.p.some((p) => p.key === b.fromKey)) throw new HttpError(404, "battle");
      if (old.data.next) room = await join(who, old.data.next, key);
      else {
        room = await create(who, b, key);
        const now = await change(b.from, (d) => { if (d.next) return false; d.next = room.code; return true; });
        if (now.next !== room.code) room = await join(who, now.next, key);
      }
    }
    return viewOf(room.code, room.data, key, true);
  }
  if (b.do === "get" || b.do === "answer" || b.do === "leave") {
    const data = await change(b.code, (d, row) => {
      const mine = d.p.find((p) => p.key === key);
      if (!mine) throw new HttpError(404, "battle");
      let touched = false;
      if (b.do === "leave" && !d.end && !mine.left) {
        mine.left = true;
        if (d.st === "open") d.st = "gone";
        touched = true;
      }
      if (d.st === "open" && age(row) > OPEN_MS) { d.st = "gone"; touched = true; }
      if (b.do === "answer" && d.at && !d.end && Array.isArray(b.answers)) {
        b.answers.slice(mine.a.length, d.q.length).forEach((x) => {
          const q = d.q[mine.a.length];
          const pick = Array.isArray(x) && Number.isInteger(x[0]) && x[0] >= 0 && x[0] < q.options.length ? x[0] : null;
          const ms = Array.isArray(x) && Number.isFinite(x[1]) ? Math.round(x[1]) : Infinity;
          mine.a.push([pick, Math.min(limitOf(q) * 1000, Math.max(0, ms))]);
          mine.t = Date.now();
          touched = true;
        });
      }
      return settle(d) || touched;
    });
    return viewOf(String(b.code), data, key, Boolean(b.full));
  }
  throw new HttpError(400, "bad");
}
