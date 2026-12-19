// Хоёр хүний ба бүх ангийн тулаанд нийтлэг шалгалт, оноо.
import "../public/js/battlecore.js";
import { HttpError, readState, whoIs } from "./server.js";

const { limitOf, points } = globalThis.MBABattle;

export const str = (v, n) => { if (typeof v !== "string" || !v || v.length > n) throw new HttpError(400, "bad"); return v; };

export function cleanQuestion(q) {
  if (!q || !Array.isArray(q.options) || q.options.length < 2 || q.options.length > 4) throw new HttpError(400, "bad");
  const answer = Number(q.answer);
  if (!Number.isInteger(answer) || answer < 0 || answer >= q.options.length) throw new HttpError(400, "bad");
  return { text: str(q.text, 600), options: q.options.map((o) => str(String(o), 200)), answer, level: [1, 2, 3].includes(q.level) ? q.level : 1, topicKey: str(q.topicKey, 20), solution: q.solution ? str(q.solution, 1500) : "" };
}

// [сонголт, миллисекунд]. Сонголтгүй бол null.
export function cleanAnswer(q, x) {
  const pick = Array.isArray(x) && Number.isInteger(x[0]) && x[0] >= 0 && x[0] < q.options.length ? x[0] : null;
  const ms = Array.isArray(x) && Number.isFinite(x[1]) ? Math.round(x[1]) : Infinity;
  return [pick, Math.min(limitOf(q) * 1000, Math.max(0, ms))];
}

export const scoreOf = (questions, answers) => ({
  right: answers.filter(([pick], i) => pick === questions[i].answer).length,
  score: answers.reduce((n, [pick, ms], i) => n + points(questions[i], pick, ms), 0),
});

export async function person(req) {
  const who = await whoIs(req);
  if (!who || who.role !== "student") return { sid: null, name: "Зочин", cls: null };
  const st = (await readState()).data.students.find((s) => s.id === who.id);
  if (!st) throw new HttpError(401, "login");
  return { sid: st.id, name: st.name, cls: st.classId || null };
}
