// Бүх ангиараа тулалдах өрөө. Багш самбар дээрээ нээж, сурагчид кодоор нэгдэнэ.
// Өрөө "bc_<код>" мөр, сурагч бүр өөрийн "bc_<код>_<тэмдэг>" мөртэй: 26 таблет зэрэг бичихэд бие биенээ хүлээхгүй.
// Сурагчид 3–10-уулаа тулалдахад мөн энэ өрөөг ашиглана: тоо нь гүйцмэгц өөрөө эхэлнэ.
// Код: багшийнх 1000–1199, сурагчдынх 1200–1999, хоёр хүнийх (battle.js) 2000-аас дээш. Мөрийн тоо хязгаартай.
import { createHash, randomInt } from "node:crypto";
import "../public/js/battlecore.js";
import { eq, HttpError, readState, rest, whoIs } from "./server.js";
import { cleanAnswer, cleanQuestion, person, scoreOf, str } from "./battlerules.js";

const { limitOf } = globalThis.MBABattle;
const REUSE_MS = 2 * 3600e3;
const OPEN_MS = 60 * 60e3;
const GROUP_OPEN_MS = 10 * 60e3;
const STALL_MS = 50e3; // ийм удаан хариулаагүй бол холболт тасарсан гэж үзэж, хүлээхгүй
const START_MS = 8000;
const MAX_PLAYERS = 60;

export const isClassCode = (code) => /^1\d{3}$/.test(String(code));
const roomId = (code) => `bc_${code}`;
const now = () => new Date().toISOString();
const age = (row) => Date.now() - new Date(row.updated_at).getTime();
const put = (id, data) => rest("app_state", { method: "POST", body: { id, data, updated_at: now() }, prefer: "resolution=merge-duplicates,return=minimal" });
const one = async (id) => (await rest(`app_state?select=data,updated_at&id=${eq(id)}`))[0] || null;

async function readRoom(code) {
  if (!isClassCode(code)) throw new HttpError(404, "battle");
  const row = await one(roomId(code));
  if (!row || age(row) > REUSE_MS) throw new HttpError(404, "battle");
  return row.data;
}
async function players(code, rid) {
  const list = await rest(`app_state?select=id,data&id=like.bc_${code}_*&data->>rid=${eq(rid)}&limit=200`);
  return list.map((x) => ({ id: x.id, ...x.data })).filter((p) => !p.left || p.a.length);
}
const isOver = (d) => Boolean(d.end) || (d.at > 0 && Date.now() > d.at + d.dur);
const questionsOf = (d, p) => p.order.map((i) => d.q[i]);
const done = (d, p) => p.left || p.a.length >= d.q.length || (d.at > 0 && Date.now() - Math.max(p.t || 0, d.at) > STALL_MS);

function boardOf(d, list) {
  const rows = list.map((p) => ({ id: p.id, name: p.name, n: p.a.length, done: done(d, p), ...scoreOf(questionsOf(d, p), p.a) })).sort((a, b) => b.score - a.score);
  // Оноо тэнцвэл байр ижил
  rows.forEach((r, i) => { r.rank = i && rows[i - 1].score === r.score ? rows[i - 1].rank : i + 1; });
  return rows;
}
// Бүгд дууссан бол тулааныг хаана. Нэг удаа л бичигдэнэ.
async function finishIfDone(code, d, list) {
  if (!d.at || d.end || Date.now() < d.at || !list.length) return;
  if (!isOver(d) && !list.every((p) => done(d, p))) return;
  d.end = Date.now();
  await put(roomId(code), d);
}
async function openRoom(from, to, d) {
  for (let i = 0; i < 40; i += 1) {
    const code = String(randomInt(from, to));
    const old = await one(roomId(code));
    const busy = old && (old.data.end || old.data.st === "gone" ? 10 * 60e3 : old.data.size && old.data.st === "open" ? GROUP_OPEN_MS : REUSE_MS);
    if (old && age(old) < busy) continue; // дөнгөж дууссан өрөөний дүнг сурагчид харж байж магадгүй
    await put(roomId(code), d);
    return code;
  }
  throw new HttpError(503, "busy");
}
function newRoom(b, extra) {
  if (!Array.isArray(b.questions) || b.questions.length < 3 || b.questions.length > 20) throw new HttpError(400, "bad");
  const q = b.questions.map(cleanQuestion);
  return {
    rid: b.key, key: b.key, st: "open", subject: b.subject === "phys" ? "phys" : "math",
    grade: [6, 7, 8, 9].includes(b.grade) ? b.grade : 6, topicKey: b.topicKey ? str(b.topicKey, 20) : null,
    q, at: 0, end: 0, next: null, dur: q.reduce((n, x) => n + limitOf(x) * 1000 + 2500, 0) + 15000, ...extra,
  };
}
const show = ({ name, n, done: d, right, score, rank }) => ({ name, n, done: d, right, score, rank });

/* ---------- Багш (самбар) ---------- */
async function hostView(code, d, full) {
  const list = await players(code, d.rid);
  await finishIfDone(code, d, list);
  const out = { code, status: d.st, now: Date.now(), at: d.at, end: d.end, until: d.at ? d.at + d.dur : 0, total: d.q.length, title: d.title, players: boardOf(d, list).map(show), questions: full ? d.q : undefined };
  if (d.end) {
    out.stats = d.q.map((_, i) => {
      const got = list.map((p) => [p.order.indexOf(i), p]).filter(([k, p]) => k < p.a.length);
      return { n: got.length, right: got.filter(([k, p]) => p.a[k][0] === d.q[i].answer).length };
    });
  }
  return out;
}
async function host(req, b) {
  if (b.do === "create") {
    const who = await whoIs(req);
    if (!who || who.role !== "teacher") throw new HttpError(401, "login");
    const cls = b.classId ? (await readState()).data.classes.find((c) => c.id === b.classId) : null;
    const d = newRoom(b, { cls: cls ? cls.id : null, title: cls ? cls.name : "" });
    const code = await openRoom(1000, 1200, d);
    if (b.from) {
      const was = await readRoom(String(b.from)).catch(() => null);
      if (was && was.key === b.fromKey) { was.next = code; was.end ||= Date.now(); await put(roomId(b.from), was); }
    }
    return hostView(code, d, true);
  }
  const code = String(b.code);
  const d = await readRoom(code);
  if (d.key !== b.key) throw new HttpError(404, "battle");
  if (b.do === "start" && d.st === "open") { d.st = "live"; d.at = Date.now() + START_MS; await put(roomId(code), d); }
  else if (b.do === "stop" && d.st === "live" && !d.end) { d.end = Date.now(); await put(roomId(code), d); }
  else if (b.do === "cancel" && d.st === "open") { d.st = "gone"; await put(roomId(code), d); }
  return hostView(code, d, Boolean(b.full));
}

/* ---------- Сурагч ---------- */
const playerId = (code, mark) => `bc_${code}_${createHash("sha256").update(mark).digest("hex").slice(0, 12)}`;
function shuffled(n) {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i -= 1) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
async function mine(code, b, d) {
  if (!/^[0-9a-f]{12}$/.test(String(b.pid))) throw new HttpError(404, "battle");
  const row = await one(`bc_${code}_${b.pid}`);
  if (!row || row.data.rid !== d.rid || row.data.key !== b.key) throw new HttpError(404, "battle");
  return row.data;
}
async function playerView(code, pid, d, p, full) {
  let list = null;
  if (d.size) { // сурагчдын өрөө: хөтлөх багш байхгүй тул төгсгөлийг нь сурагчдын хүсэлт шийднэ
    list = await players(code, d.rid);
    await finishIfDone(code, d, list);
  }
  const over = isOver(d);
  const q = questionsOf(d, p);
  const out = {
    kind: "class", code, pid, status: d.st, now: Date.now(), at: d.at, end: over ? d.end || d.at + d.dur : 0, next: d.next || null, title: d.title,
    subject: d.subject, grade: d.grade, topicKey: d.topicKey, total: q.length,
    me: { name: p.name, n: p.a.length, ...scoreOf(q, p.a), answers: full ? p.a : undefined }, questions: full ? q : undefined,
  };
  if (d.size) {
    out.size = d.size;
    out.mine = d.key === p.key;
    if (d.st === "open") out.names = list.map((x) => x.name);
  }
  if (over || p.a.length) {
    const rows = boardOf(d, list || await players(code, d.rid));
    const row = rows.find((r) => r.id === `bc_${code}_${pid}`);
    out.rank = row ? row.rank : null;
    out.count = rows.length;
    out.doneCount = rows.filter((r) => r.done).length;
    if (over) out.top = rows.slice(0, 3).map(show);
  }
  return out;
}
// Зэрэг нэгдсэн хоёр хүүхэд хоёулаа эхлүүлэхийг оролдож болох тул түрүүлснийг нь үлдээнэ
async function begin(code, d) {
  const row = await one(roomId(code));
  if (!row || row.data.rid !== d.rid) throw new HttpError(404, "battle");
  if (row.data.st === "open") {
    const next = { ...row.data, st: "live", at: Date.now() + START_MS };
    const ok = await rest(`app_state?id=${eq(roomId(code))}&updated_at=${eq(row.updated_at)}&select=id`, { method: "PATCH", body: { data: next, updated_at: now() }, prefer: "return=representation" });
    Object.assign(d, ok.length ? next : (await readRoom(code)));
  } else Object.assign(d, row.data);
}
// Сурагч өөрөө 3–10 хүний тулаан үүсгэнэ
async function createGroup(who, b, key) {
  const size = Number(b.size);
  if (!Number.isInteger(size) || size < 3 || size > 10) throw new HttpError(400, "bad");
  if (b.from) {
    const was = await readRoom(String(b.from));
    if (was.next) return join(who, was.next, key);
  }
  const d = newRoom(b, { cls: who.cls, title: "", host: who.name, size });
  const code = await openRoom(1200, 2000, d);
  if (b.from) {
    const id = roomId(String(b.from));
    const row = await one(id);
    const ok = row.data.next ? [] : await rest(`app_state?id=${eq(id)}&updated_at=${eq(row.updated_at)}&select=id`, { method: "PATCH", body: { data: { ...row.data, next: code }, updated_at: now() }, prefer: "return=representation" });
    if (!ok.length) { // өөр хүүхэд түрүүлж үүсгэжээ
      d.st = "gone";
      await put(roomId(code), d);
      return join(who, (await readRoom(String(b.from))).next, key);
    }
  }
  return join(who, code, key);
}
async function join(who, code, key) {
  const d = await readRoom(code);
  if (d.st === "gone") throw new HttpError(404, "battle");
  if (isOver(d)) throw new HttpError(409, "over");
  const id = playerId(code, who.sid ? `s:${who.sid}` : `g:${key}`);
  const old = await one(id);
  let p;
  if (old && old.data.rid === d.rid) p = { ...old.data, key, left: false }; // нөгөө таблетаас үргэлжлүүлж байна
  else {
    if ((await players(code, d.rid)).length >= (d.size || MAX_PLAYERS)) throw new HttpError(409, "full");
    p = { rid: d.rid, key, name: who.sid ? who.name : `Зочин ${parseInt(id.slice(-5), 16) % 90 + 10}`, order: shuffled(d.q.length), a: [], left: false };
  }
  p.t = Date.now();
  await put(id, p);
  if (d.size && d.st === "open" && (await players(code, d.rid)).length >= d.size) await begin(code, d);
  return playerView(code, id.slice(-12), d, p, true);
}
async function player(req, b, key) {
  const code = String(b.code);
  if (b.do === "create") return createGroup(await person(req), b, key);
  if (b.do === "join") return join(await person(req), code, key);
  const d = await readRoom(code);
  const p = await mine(code, b, d);
  const id = `bc_${code}_${b.pid}`;
  if (b.do === "start" && d.size && d.key === key && d.st === "open" && (await players(code, d.rid)).length >= 2) await begin(code, d);
  if (b.do === "leave" && d.size && d.st === "open" && d.key === key) { d.st = "gone"; await put(roomId(code), d); } // үүсгэсэн нь болив
  if (b.do === "leave" && !p.left && !isOver(d)) { p.left = true; await put(id, p); }
  if (b.do === "answer" && d.at && !isOver(d) && Array.isArray(b.answers) && b.answers.length > p.a.length) {
    const q = questionsOf(d, p);
    b.answers.slice(p.a.length, q.length).forEach((x) => p.a.push(cleanAnswer(q[p.a.length], x)));
    p.t = Date.now();
    await put(id, p);
  }
  return playerView(code, b.pid, d, p, Boolean(b.full));
}

export const classBattle = (req, b, key) => (b.host ? host(req, { ...b, key }) : player(req, b, key));

export async function classRooms(clsId) {
  const since = new Date(Date.now() - OPEN_MS).toISOString();
  const list = await rest(`app_state?select=id,host:data->>host,subject:data->>subject,grade:data->>grade,size:data->>size,updated_at&id=like.bc_*&data->>st=eq.open&data->>cls=${eq(clsId)}&updated_at=gt.${encodeURIComponent(since)}&order=updated_at.desc&limit=20`);
  // Багшийн хамгийн сүүлд нээсэн нэг тулаан, сурагчдын сүүлийн 10 минутын өрөөнүүд
  const teacher = list.find((r) => !r.host);
  return list.filter((r) => (r.host ? age(r) < GROUP_OPEN_MS : r === teacher)).map((r) => ({ code: r.id.slice(3), name: r.host || "Багшийн тулаан", subject: r.subject, grade: Number(r.grade), size: Number(r.size) || 0, whole: !r.host }));
}
