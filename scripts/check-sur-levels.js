// Сур харваа тоглоомын үе бүр шийдтэй эсэхийг шалгана: node scripts/check-sur-levels.js
global.window = {};
require("../public/js/surlevels.js");
require("../public/js/surcore.js");
const { SurCore: C, SurLevels: L } = window;
let bad = 0;
for (const g of [6, 7, 8, 9]) L[g].forEach((l, i) => {
  const s = C.solve(l);
  const [x0, x1, y0, y1] = l.field;
  const inField = l.t.every(([x, y]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
  const start = C.shoot(l, C.begin(l), l.t.map((_, k) => k)).why === "ok";
  const want = l.mode === "pt" ? l.t.length : 1;
  const ok = s.length === want && inField && !start;
  if (!ok) bad += 1;
  console.log(ok ? "ok  " : "FAIL", `${g}-${i + 1}`, s.map((r) => Object.entries(r.n).map(([k, n]) => `${k}=${n}/${(l.p[k])[2]}`).join(" ")).join(" | "), start ? "(эхний тохиргоо шийд!)" : "");
});
console.log("алдаа", bad);
process.exit(bad ? 1 : 0);
