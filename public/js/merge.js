// Өөрчлөлтийг олох (diff), нэмэх (apply). Хөтөч, сервер хоёулаа үүнийг ашиглана.
(function (root) {
  const LISTS = ["classes", "students", "materials", "assignments", "submissions", "attempts"];
  const rows = (d, k) => (d && Array.isArray(d[k]) ? d[k] : []);
  const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

  // base-ээс now болоход юу өөрчлөгдсөн бэ. Өөрчлөлтгүй бол null.
  function diff(base, now) {
    const out = { add: {}, remove: {}, set: {}, xp: {} };
    let any = false;
    LISTS.forEach((k) => {
      const was = new Map(rows(base, k).map((x) => [x.id, x]));
      const is = new Map(rows(now, k).map((x) => [x.id, x]));
      const add = [...is.values()].filter((x) => !was.has(x.id));
      const remove = [...was.keys()].filter((id) => !is.has(id));
      if (add.length) { out.add[k] = add; any = true; }
      if (remove.length) { out.remove[k] = remove; any = true; }
      is.forEach((b, id) => {
        const a = was.get(id);
        if (!a) return;
        new Set([...Object.keys(a), ...Object.keys(b)]).forEach((f) => {
          if (same(a[f], b[f])) return;
          any = true;
          if (k === "students" && f === "xp") out.xp[id] = (b.xp || 0) - (a.xp || 0);
          else ((out.set[k] ||= {})[id] ||= {})[f] = b[f] ?? null;
        });
      });
    });
    if (!same(base.teacherName, now.teacherName)) { out.teacherName = now.teacherName; any = true; }
    return any ? out : null;
  }

  function apply(state, d) {
    const out = { ...state };
    LISTS.forEach((k) => {
      const gone = new Set((d && d.remove && d.remove[k]) || []);
      const sets = (d && d.set && d.set[k]) || {};
      const list = rows(state, k).filter((x) => !gone.has(x.id)).map((x) => {
        let y = x;
        if (Object.hasOwn(sets, x.id)) y = { ...y, ...sets[x.id] };
        if (k === "students" && d && d.xp && Object.hasOwn(d.xp, x.id)) y = { ...y, xp: (y.xp || 0) + d.xp[x.id] };
        return y;
      });
      const have = new Set(list.map((x) => x.id));
      ((d && d.add && d.add[k]) || []).forEach((x) => { if (!have.has(x.id)) { have.add(x.id); list.push(x); } });
      out[k] = list;
    });
    if (d && d.teacherName) out.teacherName = d.teacherName;
    return out;
  }

  root.MBAMerge = { LISTS, diff, apply };
})(globalThis);
