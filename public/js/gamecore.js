/* «Мазаалайн аян» тоглоомын дүрэм: зураглалгүй, зөвхөн тооцоо. Үеийг scripts/make-game-levels.js үүсгэж, бодогддогийг нь шалгана. */
(function (root) {
  /* Газрын зураг: # хад, S эхлэл, G гэр, a–e тооны байрлал. Доод мөрөнд # байхгүй бол хонхор. */
  const MAPS = {
    flat: ["..........", "..........", "S.a.b.c.G.", "##########"],
    hill: ["..........", "..........", "....b.....", "S.a###.c.G", "##########"],
    pit: ["..........", "..........", "Sa...b.c.G", "###.####.#"],
    valley: ["..........", "..........", "Sa......bG", "###.cd.###", "##########"],
    stairs: ["..........", "..........", "....b.....", "..a###c...", "S.#####.dG", "##########"],
    bridge: ["..........", "..........", "....a.b...", "S..#####..", "##........", "##.c.d..G.", "##########"],
    zigzag: ["..........", "S.a.......", "#####.....", ".......b..", "...#######", "Gd..c.....", "##########"],
    long: ["..........", "..........", "....a.b...", "S..####...", "##........", "##.c.d..eG", "##########"],
  };
  const LIMIT = 999;

  function board(level) {
    const rows = MAPS[level.map].map((r) => (level.flip ? [...r].reverse().join("") : r));
    const b = { w: rows[0].length, h: rows.length, rows, items: [], start: null, goal: null };
    rows.forEach((r, y) => [...r].forEach((c, x) => {
      if (c === "S") b.start = [x, y];
      else if (c === "G") b.goal = [x, y];
      else if (c >= "a" && c <= "e") b.items.push({ x, y, op: level.ops[c.charCodeAt(0) - 97], i: c.charCodeAt(0) - 97 });
    }));
    return b;
  }

  const num = (n) => (n < 0 ? `−${-n}` : String(n));
  const par = (n) => (n < 0 ? `(${num(n)})` : String(n));
  const frac = (op) => { const f = op.slice(1).replace(":", "/"); return f[0] === "-" ? `(−${f.slice(1)})` : f; };
  /* Үйлдэл: "+5", "-7", "*3", "/2" (тоо нь сөрөг байж болно: "+-4"), "^2", "^3", "r" (язгуур), "c" (куб язгуур), "f2:3" (2/3-оор үржүүлэх), "%20" (20%-иар өсгөх), "%-20" */
  function label(op) {
    const n = Number(op.slice(1));
    if (op === "r") return "√x";
    if (op === "c") return "∛x";
    if (op[0] === "f") return `×${frac(op)}`;
    if (op[0] === "^") return n === 2 ? "x²" : "x³";
    if (op[0] === "%") return `${n < 0 ? "−" : "+"}${Math.abs(n)}%`;
    return `${{ "+": "+", "-": "−", "*": "×", "/": "÷" }[op[0]]}${par(n)}`;
  }
  function calc(v, op) {
    const n = Number(op.slice(1));
    let r;
    if (op === "r") {
      if (v < 0) return { err: `Сөрөг тооноос язгуур гаргахгүй: ${num(v)}` };
      r = Math.round(Math.sqrt(v));
      if (r * r !== v) return { err: `√${v} нь бүхэл тоо биш. Одоохондоо авч болохгүй.` };
      return { v: r, text: `√${v} = ${r}` };
    }
    if (op === "c") {
      r = Math.round(Math.cbrt(v));
      if (r ** 3 !== v) return { err: `${num(v)}-ийн куб язгуур бүхэл тоо биш. Одоохондоо авч болохгүй.` };
      return { v: r || 0, text: `∛${par(v)} = ${num(r || 0)}` };
    }
    if (op[0] === "f") {
      const [a, b] = op.slice(1).split(":").map(Number);
      if ((v * a) % b !== 0) return { err: `${num(v)} × ${frac(op)} нь бүхэл тоо биш. Одоохондоо авч болохгүй.` };
      r = (v * a) / b || 0;
      if (Math.abs(r) > LIMIT) return { err: `Тоо ${LIMIT}-аас хэтэрнэ. Өөр дарааллаар оролд.` };
      return { v: r, text: `${v < 0 ? `(${num(v)})` : v} × ${frac(op)} = ${num(r)}` };
    }
    if (op[0] === "+") r = v + n;
    else if (op[0] === "-") r = v - n;
    else if (op[0] === "*") r = v * n;
    else if (op[0] === "^") r = v ** n;
    else if (op[0] === "/") {
      if (v % n !== 0) return { err: `${num(v)} ÷ ${par(n)}: үлдэгдэлгүй хуваагдахгүй. Одоохондоо авч болохгүй.` };
      r = v / n;
    } else {
      if (v <= 0) return { err: "Процентоор өсгөх, бууруулахад тоо эерэг байх ёстой." };
      if ((v * (100 + n)) % 100 !== 0) return { err: `${num(v)}-ийн ${Math.abs(n)}% нь бүхэл тоо биш. Одоохондоо авч болохгүй.` };
      r = (v * (100 + n)) / 100;
    }
    r = r === 0 ? 0 : r; // −0 гаргахгүй
    if (Math.abs(r) > LIMIT) return { err: `Тоо ${LIMIT}-аас хэтэрнэ. Өөр дарааллаар оролд.` };
    const l = v < 0 ? (op[0] === "+" || op[0] === "-" ? num(v) : `(${num(v)})`) : String(v);
    if (op[0] === "^") return { v: r, text: `${l}${n === 2 ? "²" : "³"} = ${num(r)}` };
    if (op[0] === "%") return { v: r, text: `${Math.abs(n)}% ${n > 0 ? "өсгөвөл" : "буурвал"}: ${v} × ${(100 + n) / 100} = ${r}` };
    return { v: r, text: `${l} ${label(op)[0]} ${par(n)} = ${num(r)}` };
  }

  const open = (b, x, y) => x >= 0 && x < b.w && y >= 0 && (y >= b.h || b.rows[y][x] !== "#");

  /* Нэг нүүдэл. dir: −1 зүүн, 1 баруун. jump: саадыг давж 2 нүд урагшилна. Буцаах нь: { state, path, got } эсвэл { err } */
  function move(b, s, dir, jump) {
    const { x, y } = s;
    const path = [];
    if (!jump) {
      if (open(b, x + dir, y)) path.push([x + dir, y]);
      else if (open(b, x, y - 1) && open(b, x + dir, y - 1)) path.push([x, y - 1], [x + dir, y - 1]);
      else return { err: "Энд хад хаажээ." };
    } else {
      if (!open(b, x, y - 1) || !open(b, x + dir, y - 1)) return { err: "Энд үсрэх зай алга." };
      path.push([x, y - 1], [x + dir, y - 1]);
      if (open(b, x + 2 * dir, y - 1)) path.push([x + 2 * dir, y - 1]);
    }
    let [cx, cy] = path[path.length - 1];
    while (open(b, cx, cy + 1)) {
      cy += 1;
      if (cy >= b.h) return { err: "Хонхор байна! Үсэрч давна." };
      path.push([cx, cy]);
    }
    let { v, mask } = s;
    const got = [];
    for (let k = 0; k < path.length; k += 1) {
      const it = b.items.find((t) => t.x === path[k][0] && t.y === path[k][1] && !(mask & (1 << t.i)));
      if (!it) continue;
      const r = calc(v, it.op);
      if (r.err) return { err: r.err };
      v = r.v;
      mask |= 1 << it.i;
      got.push({ at: k, i: it.i, v, text: r.text });
    }
    return { state: { x: cx, y: cy, v, mask }, path, got };
  }

  const MOVES = [[1, false], [-1, false], [1, true], [-1, true]];
  const begin = (b, level) => ({ x: b.start[0], y: b.start[1], v: level.start, mask: 0 });
  const won = (b, level, s) => s.x === b.goal[0] && s.y === b.goal[1] && s.v === level.goal;

  /* Бүх боломжийг шалгана. visit(state, gun) үнэн буцаавал зогсоно; тэр төлөвт хүрэх замыг буцаана. */
  function search(b, from, visit) {
    const key = (s) => `${s.x},${s.y},${s.v},${s.mask}`;
    const seen = new Set([key(from)]);
    let layer = [{ s: from, prev: null, m: null }];
    for (let depth = 0; layer.length; depth += 1) {
      const next = [];
      for (const n of layer) {
        if (visit(n.s, depth)) { const way = []; for (let q = n; q.prev; q = q.prev) way.unshift(q.m); return way; }
        for (const m of MOVES) {
          const r = move(b, n.s, m[0], m[1]);
          if (r.err) continue;
          const k = key(r.state);
          if (!seen.has(k)) { seen.add(k); next.push({ s: r.state, prev: n, m }); }
        }
      }
      layer = next;
    }
    return null;
  }
  const solve = (b, level, from) => search(b, from || begin(b, level), (s) => won(b, level, s));

  root.GameCore = { MAPS, MOVES, board, begin, move, won, calc, label, num, search, solve };
  if (typeof module !== "undefined") module.exports = root.GameCore;
})(typeof window !== "undefined" ? window : globalThis);
