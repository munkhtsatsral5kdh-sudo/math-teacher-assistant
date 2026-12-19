// Battle-ийн хугацаа, оноо. Хөтөч, сервер хоёулаа үүнийг ашиглана.
(function (root) {
  const BASE = { 1: 12, 2: 18, 3: 25 };
  // Урт бичвэртэй асуултад унших хугацаа нэмнэ (15 тэмдэгт тутамд 1 секунд, ихдээ 8)
  function limitOf(q) {
    const size = String(q.text).length + q.options.join("").length;
    return (BASE[q.level] || 15) + Math.min(8, Math.max(0, Math.ceil((size - 60) / 15)));
  }
  // Зөв бол 100, хурдан байх тусам 50 хүртэл нэмэгдэнэ
  function points(q, pick, ms) {
    if (pick !== q.answer) return 0;
    return 100 + Math.round(50 * Math.max(0, 1 - ms / (limitOf(q) * 1000)));
  }
  root.MBABattle = { COUNT: 7, MAX: 150, limitOf, points };
})(globalThis);
