/* Сур харваа: тоглоомын дүрэм (зураг, товчгүй). */
(function () {
  const EPS = 1e-6;
  const val = (level, n) => Object.fromEntries([...Object.entries(level.v), ...Object.entries(level.p).map(([k, r]) => [k, n[k] / r[2]])]);
  function fn(v) {
    if (v.B !== undefined) return (x) => (v.C - v.A * x) / v.B;
    if (v.q) return (x) => v.a * x * x + (v.b || 0) * x + (v.c || 0);
    return (x) => (v.m || 0) * x + (v.c || 0);
  }
  /* Нэг харваа. n: { нэр: бүхэл тоо (утга × хуваарь) }. left: үлдсэн байн дугаарууд.
     end: сум зогссон x (f үед). why: ok | miss | wall | out | need */
  function shoot(level, n, left) {
    const v = val(level, n);
    if (level.mode === "pt") {
      const hit = left.filter((i) => level.t[i][0] === v.x && level.t[i][1] === v.y);
      return { v, hit, why: hit.length ? "ok" : "miss" };
    }
    const f = fn(v);
    const [, x1, y0, y1] = level.field;
    const inside = (x) => f(x) >= y0 - EPS && f(x) <= y1 + EPS;
    let end = x1;
    let why = "miss";
    if (!inside(0)) return { v, f, hit: [], end: 0, why: "out" };
    for (let x = 0; x <= x1 + EPS; x += 0.01) if (!inside(x)) { end = x - 0.01; why = "out"; break; }
    const w = level.wall;
    if (w && w[0] <= end && f(w[0]) >= w[1] - EPS && f(w[0]) <= w[2] + EPS) { end = w[0]; why = "wall"; }
    const hit = left.filter((i) => level.t[i][0] <= end + EPS && Math.abs(f(level.t[i][0]) - level.t[i][1]) < EPS);
    if (hit.length === left.length) {
      const need = level.need || {};
      const peak = need.peak ? Math.abs(-v.b / (2 * v.a) - need.peak[0]) < EPS && Math.abs(f(need.peak[0]) - need.peak[1]) < EPS : true;
      const slope = need.m === undefined || Math.abs(v.m - need.m) < EPS;
      why = peak && slope ? "ok" : "need";
    }
    return { v, f, hit, end, why };
  }
  const begin = (level) => Object.fromEntries(Object.keys(level.p).map((k) => [k, Math.max(0, level.p[k][0])]));
  /* Бүх боломжит тохиргооноос зөвийг нь олно (шалгалтад). */
  function solve(level) {
    const keys = Object.keys(level.p);
    const out = [];
    const all = level.t.map((_, i) => i);
    (function go(i, n) {
      if (i === keys.length) { const r = shoot(level, n, all); if (r.why === "ok") out.push({ n: { ...n }, hit: r.hit }); return; }
      const [a, b] = level.p[keys[i]];
      for (let k = a; k <= b; k += 1) go(i + 1, { ...n, [keys[i]]: k });
    })(0, {});
    return out;
  }
  window.SurCore = { shoot, begin, solve, fn, val };
})();
