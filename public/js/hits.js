// Хандалтын тоолуур: нэг төхөөрөмж өдөрт нэг удаа (багшийн хуудас ч мөн). Зөвхөн энэ компьютер дээрх туршилт тоологдохгүй.
(function () {
  var KEY = "mta_hit";
  var local = /^(localhost|127\.|192\.168\.|10\.|\[::1\])/.test(location.hostname);
  var get = function (k) { try { return localStorage.getItem(k); } catch (e) { return "x"; } };
  var set = function (k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* хадгалах боломжгүй */ } };
  var day = function () { return new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10); };

  function ask(body) {
    return fetch("/api/hits", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  function run() {
    var last = get(KEY);
    var count = location.protocol !== "file:" && !navigator.webdriver && last !== "off" && last !== "x" && last !== day() && (!local || get("mta_hit_test") === "1");
    if (!count) return null;
    set(KEY, day());
    return ask({ visit: true, first: !last }).catch(function (e) { set(KEY, last); throw e; });
  }
  var sent = run();
  if (sent) sent.catch(function () {});
  var nf = function (n) { return String(n).replace(/\B(?=(\d{3})+$)/g, " "); };
  window.Hits = {
    read: function () { return sent || ask({}); },
    nf: nf,
    since: function (d) { return d ? d.replace(/-/g, ".") : ""; }
  };

  var box = document.getElementById("hm-hits");
  if (box) window.Hits.read().then(function (h) {
    if (!h.total) return;
    var one = function (n, t) { return "<div><b>" + nf(n) + "</b><span>" + t + "</span></div>"; };
    var A = window.GameArt;
    var art = A ? '<svg class="hm-hits-bg" viewBox="0 0 1200 300" preserveAspectRatio="xMinYMax slice" aria-hidden="true">' + A.steppe("ht", 196, 300, "day") +
      A.cloud(420, 62, 0.62) + A.cloud(1090, 50, 0.5) + window.Art.gerArt(20, 128, 0.8) + '<path d="M-20 300V262Q160 222 420 262T1220 250V300Z" fill="#4c9440"/></svg>' +
      '<div class="hm-hits-bear" aria-hidden="true">' + window.Art.bear("hi") + "</div>" : "";
    box.innerHTML = art + '<div class="hm-hits-in"><h2>Бидэнтэй хамт байна</h2><div class="hm-hits-n">' + one(h.today, "Өнөөдрийн хандалт") + one(h.total, "Нийт хандалт") + one(h.devices, "Төхөөрөмж") + "</div>" +
      "<p>Тоолж эхэлсэн: " + window.Hits.since(h.since) + ". Нэг төхөөрөмжийг өдөрт нэг удаа тоолно.</p></div>";
    box.hidden = false;
  }).catch(function () {});
})();
