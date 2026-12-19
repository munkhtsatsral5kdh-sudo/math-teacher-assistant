// «Баавгай инженер»: үе бүр шийдтэй, эхний байрлал нь шийд биш эсэхийг шалгана: node scripts/check-eng-levels.js
global.window = {};
require("../public/js/engcore.js");
require("../public/js/englevels.js");
const { EngCore: C, EngLevels: L } = window;
let bad = 0;
for (const g of [6, 7, 8, 9]) L[g].forEach((l, i) => {
  const s = C.solve(l);
  const all = l.k === "light" ? 2 ** l.m.length : Object.values(l.p).reduce((a, [x, y, z]) => a * Math.round((y - x) / z + 1), 1);
  const ok = s.length > 0 && s.length * 2 <= all && !C.run(l, C.begin(l)).ok;
  if (!ok) bad += 1;
  console.log(ok ? "ok  " : "FAIL", `${g}-${i + 1}`, `${s.length}/${all}`, s.slice(0, 5).map((n) => JSON.stringify(n)).join(" "));
});
console.log(L[6].length, L[7].length, L[8].length, L[9].length, "алдаа", bad);
process.exit(bad ? 1 : 0);
