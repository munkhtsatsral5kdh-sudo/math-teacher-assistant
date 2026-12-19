// physmore.js-ийн асуултуудыг шалгана: 4 өөр хувилбар, зөв хариу буруугийн жагсаалтад ороогүй, хоосон утга байхгүй.
const fs = require("fs"), path = require("path"), vm = require("vm");
const w = { console }; w.window = w; vm.createContext(w);
for (const f of ["curriculum", "bank", "physbank", "physbank7", "physbank8", "physbank9", "physmore"]) vm.runInContext(fs.readFileSync(path.join(__dirname, "../public/js", `${f}.js`), "utf8"), w, { filename: f });
let bad = 0;
const fail = (...a) => { bad += 1; if (bad < 40) console.log("АЛДАА", ...a); };
for (const [key, list] of Object.entries(w.PhysMore)) {
  list.forEach((e, i) => {
    if (e.goods) e.goods.forEach((g) => { if (e.bads.includes(g)) fail(key, i, "зөв, буруу хоёрт давхар:", g); });
    const texts = new Set(), seen = new Set();
    for (let n = 0; n < 400; n += 1) {
      const q = e.make();
      texts.add(q.text); seen.add(q.text + q.options[q.answer]);
      if (q.options.length !== 4 || new Set(q.options).size !== 4) fail(key, i, q.text, JSON.stringify(q.options));
      if (/NaN|undefined|Infinity|\{\}|-\d/.test(q.text + q.options.join() + q.solution)) fail(key, i, "утга", q.text, q.options.join("|"), q.solution);
      if (!q.solution || !q.text.includes("?")) fail(key, i, "дутуу", q.text);
    }
    if (process.argv[2] && key.startsWith(process.argv[2])) { const q = e.make(); console.log(key, e.level, q.text, "=>", q.options.join(" | "), "//", q.solution); }
  });
  const g = Number(key[1]), all = new Set();
  for (let i = 0; i < 60; i += 1) w.PhysBank.buildQuestions({ grade: g, topicKey: key, count: 5 }).forEach((q) => all.add(q.text + q.options[q.answer]));
  const twenty = w.PhysBank.buildQuestions({ grade: g, topicKey: key, count: 20 }).length;
  console.log(key, "өөр асуулт:", all.size, "| 20-оос", twenty);
}
console.log(Object.keys(w.PhysMore).length, "сэдэв,", bad, "алдаа");
process.exit(bad ? 1 : 0);
