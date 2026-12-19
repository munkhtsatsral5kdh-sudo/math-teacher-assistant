/* Математикийн бичиглэл: «3/4», «√(x + 1)» гэсэн бичвэрийг дэлгэцэнд гаргахдаа
   сурах бичиг шиг (хүртвэр дээр, хуваарь доор, язгуурын зураас бүтэн) харуулна.
   Бодлогын сан дахь бичвэр огт өөрчлөгдөхгүй, зөвхөн харагдах байдал солигдоно.
   Эргэлзээтэй бичиглэлийг (жишээ нь 5/2x) хөндөхгүй, хэвээр нь үлдээнэ. */
(function () {
  const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ⁿᵐᵏˣ";
  const SUB = "₀₁₂₃₄₅₆₇₈₉₊₋ₙₘₖₓᵢ";
  const TAIL = new RegExp(`^[${SUP}${SUB}°′%\\u20d7]+`);
  const NUM = /^(?:\d{1,3}(?:[ \u00a0\u2009\u202f]\d{3})+(?!\d)|\d+)(?:[.,]\d+)?/;
  const LET = /^[A-Za-zα-ωΑ-ΩπΔ]/;
  const CYR = /[а-яөүёА-ЯӨҮЁ]/;
  const isLet = (c) => !!c && LET.test(c);

  /* i байрлалаас нэг хүчин зүйл уншина: тоо, үсэг, √…, (…) */
  function atom(s, i) {
    const start = i;
    const c = s[i];
    if (c === undefined) return null;
    let node;
    if (c === "√") {
      const a = atom(s, i + 1);
      if (!a || a.node.t === "root") return null;
      const next = s[a.end];
      if (a.node.t !== "group" && (isLet(next) || next === "√")) return null; // √ab, √2x: хаана дуусахыг нь мэдэхгүй
      return { node: { t: "root", a: a.node }, end: a.end };
    }
    if (c === "(") {
      let d = 0;
      let j = i;
      for (; j < s.length; j += 1) {
        if (s[j] === "(") d += 1;
        else if (s[j] === ")") { d -= 1; if (!d) break; }
        else if (s[j] === "\n") return null;
      }
      if (d || j >= s.length) return null;
      const inner = s.slice(i + 1, j);
      if (CYR.test(inner) || /[;]/.test(inner) || !inner.trim()) return null;
      node = { t: "group", s: inner };
      i = j + 1;
    } else {
      const m = s.slice(i).match(NUM) || s.slice(i).match(LET);
      if (!m) return null;
      node = { t: "txt", s: m[0], num: /\d/.test(m[0]) };
      i += m[0].length;
    }
    const tail = s.slice(i).match(TAIL);
    if (tail) { node.tail = tail[0]; i += tail[0].length; }
    node.raw = s.slice(start, i);
    return { node, end: i };
  }

  /* Залгаа бичсэн үржвэр: 2ab, 6√3, 3(√2 + 1) */
  function term(s, i) {
    const parts = [];
    let a = atom(s, i);
    let end = i;
    while (a) {
      parts.push(a.node);
      end = a.end;
      const n = s[end];
      if (n !== "(" && n !== "√" && !isLet(n)) break;
      a = atom(s, end);
      if (!a) return null;
    }
    return parts.length ? { parts, end } : null;
  }

  const skipSpace = (s, i) => { while (s[i] === " " || s[i] === "\u00a0") i += 1; return i; };
  const wordy = (parts) => {
    let run = 0;
    for (const p of parts) { run = p.t === "txt" && !p.num && !p.tail ? run + 1 : 0; if (run > 3) return true; }
    return false;
  };

  /* Бичвэрийг задлан {t: txt|frac|root} хэсгүүд болгоно. log: эргэлзээтэй бичиглэл бүртгэнэ (шалгалтад) */
  function parse(s, log) {
    const out = [];
    let buf = "";
    let i = 0;
    const flush = () => { if (buf) { out.push({ t: "txt", s: buf }); buf = ""; } };
    const prevOk = () => { const p = i ? s[i - 1] : ""; return !p || !(/[\d.,/]/.test(p) && /[\d]/.test(s[i])) && !CYR.test(p) && p !== "/" && !isLet(p); };
    while (i < s.length) {
      const c = s[i];
      if (!(c === "√" || c === "(" || /\d/.test(c) || isLet(c)) || !prevOk()) { buf += c; i += 1; continue; }
      const n = term(s, i);
      if (!n) {
        if (c === "√" && log) log(s.slice(i, i + 14));
        buf += c; i += 1; continue;
      }
      let j = skipSpace(s, n.end);
      const spaced = j > n.end;
      if (s[j] === "/" && !wordy(n.parts)) {
        const k = skipSpace(s, j + 1);
        const d = term(s, k);
        let bad = !d || s[d.end] === "/" || wordy(d.parts) || CYR.test(s[d.end] || "");
        // «1 / 2» гэх мэт зайтай бичсэн нь тоолуур байж болох тул хаалттай үед л бутархай гэж үзнэ
        if (!bad && (spaced || k > j + 1) && !n.parts.concat(d.parts).some((p) => p.t === "group" || p.t === "root")) bad = true;
        let dparts = d && d.parts;
        let end = d && d.end;
        if (!bad && dparts.length > 1 && dparts[0].t === "txt" && dparts[0].num) {
          if (dparts[1].t === "group") { dparts = [dparts[0]]; end = k + dparts[0].raw.length; } // 1/2(a + b)
          else bad = true; // 5/2x
        } else if (!bad && dparts.length > 1 && !dparts.every((p) => p.t === "txt")) bad = true;
        if (!bad) {
          flush();
          out.push({ t: "frac", n: n.parts, d: dparts, raw: s.slice(i, end) });
          i = end;
          continue;
        }
        if (log) log(s.slice(i, Math.max(j + 1, end || 0) + 2));
        buf += s.slice(i, d ? d.end : j + 1);
        i = d ? d.end : j + 1;
        continue;
      }
      if (n.parts.some((p) => p.t === "root" || p.t === "group")) {
        flush();
        n.parts.forEach((p) => out.push(p));
      } else buf += s.slice(i, n.end);
      i = n.end;
    }
    flush();
    return out;
  }

  const el = (cls) => { const e = document.createElement("span"); e.className = cls; return e; };

  // Векторын сум: олон фонтод ⃗ тэмдэгт байдаггүй тул сумыг өөрсдөө зурна
  const VEC = /([A-Z]{1,2}|[a-z])\u20d7/;
  function text(box, s) {
    s.split(/((?:[A-Z]{1,2}|[a-z])\u20d7)/).forEach((part) => {
      if (!part) return;
      const m = part.match(VEC);
      if (!m) { box.append(part); return; }
      const v = el("mf-vec");
      v.setAttribute("role", "math");
      v.setAttribute("aria-label", `${m[1]} вектор`);
      v.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 20 6" aria-hidden="true"><path d="M1 3H18M14.5 0.8L18.5 3L14.5 5.2"/></svg>');
      v.append(m[1]);
      box.append(v);
    });
  }

  function fill(box, list) {
    list.forEach((p) => {
      if (p.t === "txt") text(box, p.s + (p.tail || ""));
      else if (p.t === "group") { box.append("("); fill(box, parse(p.s)); box.append(")" + (p.tail || "")); }
      else if (p.t === "root") {
        const r = el("mf-root");
        r.setAttribute("role", "math");
        r.setAttribute("aria-label", "√" + (p.a.raw || ""));
        r.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 10 20" preserveAspectRatio="none" aria-hidden="true"><path d="M0 12.5 L2.6 11 L5.6 19 L10 0.6"/></svg>');
        const b = el("mf-in");
        if (p.a.t === "group" && !p.a.tail) fill(b, parse(p.a.s)); else fill(b, [p.a]);
        r.append(b);
        box.append(r);
      } else {
        const f = el("mf-frac");
        f.setAttribute("role", "math");
        f.setAttribute("aria-label", p.raw);
        [["mf-n", p.n], ["mf-d", p.d]].forEach(([cls, parts]) => {
          const b = el(cls);
          if (parts.length === 1 && parts[0].t === "group" && !parts[0].tail) fill(b, parse(parts[0].s)); else fill(b, parts);
          f.append(b);
        });
        box.append(f);
      }
    });
  }

  const SKIP = "script,style,textarea,input,select,svg,.mf,[data-nomath]";

  function format(root) {
    if (root.nodeType === 3) { one(root); return; }
    if (root.nodeType !== 1) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (w.nextNode()) if (/[\/√\u20d7]/.test(w.currentNode.data)) nodes.push(w.currentNode);
    nodes.forEach(one);
  }

  function one(t) {
    if (!/[\/√\u20d7]/.test(t.data) || !t.parentElement || t.parentElement.closest(SKIP)) return;
    const list = parse(t.data);
    const has = (l) => l.some((p) => p.t === "frac" || p.t === "root" || (p.t === "group" && has(parse(p.s))));
    if (!has(list) && !VEC.test(t.data)) return;
    const box = el("mf");
    fill(box, list);
    t.replaceWith(box);
  }

  if (typeof document !== "undefined") {
    const go = () => {
      if (document.body.hasAttribute("data-mathmanual")) return; // багшийн хуудас: зөвхөн дуудсан хэсгийг
      format(document.body);
      new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.isConnected) format(n); })))
        .observe(document.body, { childList: true, subtree: true });
    };
    if (document.body) go(); else document.addEventListener("DOMContentLoaded", go);
  }
  const api = { parse, format };
  if (typeof window !== "undefined") window.MathFmt = api;
  if (typeof module !== "undefined") module.exports = api;
})();
