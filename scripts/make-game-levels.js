// «Мазаалайн аян» тоглоомын үеүдийг үүсгэж public/js/gamelevels.js-д бичнэ: node scripts/make-game-levels.js
// Үе бүр заавал бодогдоно, зүгээр л баруун тийш явахад бодогдохгүй, хэт олон хариутай байхгүй.
const fs = require("fs");
const path = require("path");
const G = require("../public/js/gamecore.js");
let seed = 20261219;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (a) => a[int(0, a.length - 1)];
const PLAN = [["flat", 0], ["hill", 0], ["pit", 0], ["valley", 0], ["stairs", 0], ["bridge", 0], ["zigzag", 0], ["long", 0], ["valley", 1], ["stairs", 1], ["zigzag", 1], ["long", 1]];

// Үйлдлүүд нь хөтөлбөрийн зорилттой таарна (public/js/curriculum.js):
//   6: бүхэл тооны 4 үйлдэл, сөрөг тоо (6.1а), квадрат зэрэг, язгуур (6.1в)
//   7: сөрөг тооны үржвэр, ногдвор, куб зэрэг, куб язгуур (7.1б)
//   8: рационал тоо: бутархайгаар үржүүлэх, зэрэг, язгуур (8.1в), процентийн өөрчлөлт (8.3а)
//   9: дээрх бүгд холимог, дараалсан процентийн өөрчлөлт (9.3а)
function op(grade, lv) {
  const t = [["+", 22], ["-", 20], ["*", 22], ["/", 18]];
  if (grade === 6) { if (lv >= 4) t.push(["+n", 22]); if (lv >= 5) t.push(["-n", 12], ["^2", 14]); if (lv >= 7) t.push(["r", 22]); }
  if (grade === 7) { t.push(["+n", 18], ["*n", 22]); if (lv >= 2) t.push(["-n", 16], ["/n", 14]); if (lv >= 4) t.push(["^2", 14], ["^3", 20]); if (lv >= 6) t.push(["c", 30], ["r", 10]); }
  if (grade === 8) { t.push(["f", 34], ["*n", 12]); if (lv >= 3) t.push(["^2", 16], ["r", 22]); if (lv >= 5) t.push(["%", 40]); }
  if (grade === 9) { t.push(["%", 42], ["f", 24], ["*n", 12], ["^2", 14], ["r", 24]); if (lv >= 5) t.push(["^3", 12], ["c", 18]); }
  let r = rnd() * t.reduce((s, x) => s + x[1], 0);
  const k = t.find((x) => (r -= x[1]) < 0)[0];
  if (k === "+") return `+${int(2, 12)}`;
  if (k === "-") return `-${int(2, 12)}`;
  if (k === "*") return `*${int(2, lv < 4 ? 4 : 6)}`;
  if (k === "/") return `/${int(2, lv < 4 ? 4 : 5)}`;
  if (k === "+n") return `+-${int(2, 12)}`;
  if (k === "-n") return `--${int(2, 9)}`;
  if (k === "*n") return `*-${int(1, 3)}`;
  if (k === "/n") return `/-${int(2, 3)}`;
  if (k === "%") return `%${pick([50, 20, 10, 25, -50, -20, -10, -25])}`;
  if (k === "f") return `f${pick(["1:2", "2:3", "3:4", "3:2", "2:5", "4:3", "5:4", "-1:2", "-2:3"])}`;
  return k;
}
// Тухайн ангийн онцлог үйлдэл бодолтод нь заавал орсон байна
const SIGN = {
  6: (lv) => (lv < 4 ? null : lv < 7 ? /^([+]-|--|\^2)/ : /^(\^2|r|[+]-|--)/),
  7: (lv) => (lv < 4 ? /^([*/+-]-)/ : lv < 6 ? /^(\^3|\*-|\/-)/ : /^(\^3|c)/),
  8: (lv) => (lv < 5 ? /^f/ : /^(%|f)/),
  9: () => /^(%|f)/,
};

function tryLevel(grade, i) {
  const [map, flip] = PLAN[i];
  const lv = i + 1;
  const n = G.MAPS[map].join("").replace(/[^a-e]/g, "").length;
  const level = { map, flip, start: int(2, lv < 4 ? 9 : 12), ops: Array.from({ length: n }, () => op(grade, lv)), goal: null };
  if (new Set(level.ops).size < n) return null;
  if (new Set(level.ops.map((o) => o[0])).size < Math.min(3, n)) return null;
  const b = G.board(level);
  const ends = new Map();
  G.search(b, G.begin(b, level), (s, d) => {
    if (s.x === b.goal[0] && s.y === b.goal[1]) {
      const e = ends.get(s.v) || { d, masks: new Set() };
      e.masks.add(s.mask);
      ends.set(s.v, e);
    }
    return false;
  });
  // Бодохгүйгээр зөвхөн урагш явах (алхах, эсвэл дандаа үсрэх) хоёр зам
  const lazy = new Set([level.start]);
  for (const jump of [false, true]) {
    let s = G.begin(b, level);
    const dir = b.goal[0] >= b.start[0] ? 1 : -1;
    for (let k = 0; k < 20; k += 1) {
      const r = G.move(b, s, dir, jump);
      const q = r.err ? G.move(b, s, dir, !jump) : r;
      if (q.err) break;
      s = q.state;
      if (s.x === b.goal[0] && s.y === b.goal[1]) { lazy.add(s.v); break; }
    }
  }
  const bits = (m) => [...m.toString(2)].filter((c) => c === "1").length;
  const need = lv <= 2 ? 2 : n >= 5 ? 3 : n === 4 ? (lv >= 5 ? 3 : 2) : 2;
  const sg = SIGN[grade](lv);
  const hasSign = (mask) => !sg || level.ops.some((o, k) => (mask & (1 << k)) && sg.test(o));
  const good = [...ends].filter(([v, e]) => !lazy.has(v) && v >= (grade === 6 && lv < 4 ? 1 : -60) && v <= (grade === 6 ? 120 : 250) && v !== 0 && e.masks.size <= (lv < 4 ? 2 : 1) && Math.min(...[...e.masks].map(bits)) >= need && [...e.masks].every(hasSign));
  if (!good.length || ends.size < Math.min(4, n + 1)) return null;
  const [goal, e] = pick(good);
  level.goal = goal;
  level.best = e.d;
  // Бодолт дундаа 0 болдог, эсвэл цээжээр бодоход хэт том тоо гардаг үеийг авахгүй
  let s = G.begin(b, level);
  for (const m of G.solve(b, level)) {
    s = G.move(b, s, m[0], m[1]).state;
    if (s.v === 0 || Math.abs(s.v) > 250) return null;
  }
  return level;
}

const out = {};
for (const grade of [6, 7, 8, 9]) {
  out[grade] = PLAN.map((_, i) => {
    let best = null; // урт, бодох юмтай замыг илүүд үзнэ
    for (let t = 0, found = 0; t < 4000 && found < 12; t += 1) {
      const l = tryLevel(grade, i);
      if (!l) continue;
      found += 1;
      const special = l.ops.filter((o) => /^(r|c|f|\^|%|.-)/.test(o)).length;
      const score = (i < 3 ? 0 : l.best) + Math.min(special, 2) * 2;
      if (!best || score > best.score) best = { l, score };
    }
    if (!best) throw new Error(`${grade}-р анги, ${i + 1}-р үе олдсонгүй`);
    return best.l;
  });
}
const body = Object.entries(out).map(([g, ls]) => `  ${g}: [\n${ls.map((l) => `    ${JSON.stringify(l)},`).join("\n")}\n  ],`).join("\n");
fs.writeFileSync(path.join(__dirname, "../public/js/gamelevels.js"), `/* scripts/make-game-levels.js үүсгэсэн. Гараар засахгүй. best: хамгийн цөөн нүүдэл. */\nwindow.GameLevels = {\n${body}\n};\n`);
console.log("ok");
