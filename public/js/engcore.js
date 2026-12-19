/* «Баавгай инженер»: физикийн дүрэм (зураггүй). Үе нь englevels.js. Шалгалт: node scripts/check-eng-levels.js
   light: 45° толь. n = толь бүрийн байрлал (0 "/", 1 "\"). Өнгө: 1 улаан, 2 ногоон, 4 хөх, нийлбэр нь холимог.
   float: давхаргууд (дээрээс доош, нягт г/см³), бие (m г, V см³). lever: хүчний момент. circ: Омын хууль. */
(function () {
  const EPS = 1e-6;
  const same = (a, b) => Math.abs(a - b) < EPS;
  const val = (L, n) => ({ ...(L.v || {}), ...(L.k === "light" ? {} : n) });

  function light(L, n) {
    const at = (list, x, y) => list.findIndex((q) => q[0] === x && q[1] === y);
    const got = L.t.map(() => 0);
    const used = new Set();
    const beams = L.src.map(([sx, sy, dx0, dy0, c]) => {
      let x = sx, y = sy, dx = dx0, dy = dy0;
      const path = [[x, y]];
      for (let i = 0; i < 120; i += 1) {
        x += dx; y += dy;
        if (x < 0 || y < 0 || x >= L.w || y >= L.h) { path.push([x - dx * 0.5, y - dy * 0.5]); break; }
        if (at(L.walls || [], x, y) >= 0 || at(L.src, x, y) >= 0) { path.push([x - dx * 0.5, y - dy * 0.5]); break; }
        const t = at(L.t, x, y);
        if (t >= 0) { got[t] |= c; path.push([x, y]); break; }
        const m = at(L.m, x, y);
        if (m >= 0) { used.add(m); path.push([x, y]); [dx, dy] = n[m] ? [dy, dx] : [-dy, -dx]; }
      }
      return { c, path };
    });
    return { ok: L.t.every((t, i) => got[i] === t[2]), got, beams, used };
  }

  // Биеийн тогтох байрлал: 0 = гадаргуу дээр, j = j-р заагт, давхаргын тоо = ёроолд; нягт яг тэнцвэл "h" + давхарга
  function rest(liq, d) {
    const h = liq.findIndex((q) => same(q[1], d));
    return h >= 0 ? `h${h}` : liq.filter((q) => q[1] < d).length;
  }
  function float(L, n) {
    const v = val(L, n);
    const liq = L.liq.map((q) => (q[1] === null ? [q[0], v.r, q[2]] : q));
    const obj = L.obj.map((o, i) => {
      const m = o.m ?? v[`m${i + 1}`], V = o.V ?? v[`V${i + 1}`];
      return { m, V, d: m / V, at: rest(liq, m / V), goal: o.goal };
    });
    return { ok: obj.every((o) => o.at === o.goal), obj, liq };
  }

  function lever(L, n) {
    const v = val(L, n);
    const sum = (a) => a.reduce((s, [F, d]) => s + F * d, 0);
    const right = [...(L.R || []), [v.F, v.d]];
    const a = sum(L.L), b = sum(right);
    return { ok: same(a, b), a, b, right, side: same(a, b) ? 0 : a > b ? -1 : 1 };
  }

  function circ(L, n) {
    const v = val(L, n);
    const R = ["R1", "R2", "R3"].map((k) => v[k]).filter((x) => x !== undefined);
    const par = (a, b) => (a * b) / (a + b);
    const all = { one: () => R[0], ser: () => R.reduce((a, b) => a + b, 0), par: () => par(R[0], R[1]), mix: () => R[0] + par(R[1], R[2]) }[L.kind]();
    const I = v.U / all;
    const drop = L.kind === "par" ? R.map(() => v.U) : L.kind === "mix" ? [I * R[0], I * par(R[1], R[2]), I * par(R[1], R[2])] : R.map((r) => I * r);
    const read = { I, U1: drop[0], U2: drop[1], P: v.U * I };
    return { ok: Object.entries(L.goal).every(([k, x]) => same(read[k], x)), ...read, U: v.U, R };
  }

  const RUN = { light, float, lever, circ };
  const run = (L, n) => RUN[L.k](L, n);
  const begin = (L) => (L.k === "light" ? L.m.map((q) => q[2]) : Object.fromEntries(Object.entries(L.p).map(([k, r]) => [k, r[3]])));
  const round = (x) => Math.round(x * 1000) / 1000;
  function solve(L) {
    const out = [];
    if (L.k === "light") {
      for (let b = 0; b < 2 ** L.m.length; b += 1) { const n = L.m.map((_, i) => (b >> i) & 1); if (run(L, n).ok) out.push(n); }
      return out;
    }
    const ks = Object.keys(L.p);
    (function go(i, n) {
      if (i === ks.length) { if (run(L, n).ok) out.push(n); return; }
      const [a, z, s] = L.p[ks[i]];
      for (let x = a; x <= z + EPS; x = round(x + s)) go(i + 1, { ...n, [ks[i]]: x });
    })(0, {});
    return out;
  }
  window.EngCore = { run, begin, solve, round };
})();
