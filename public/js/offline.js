// Интернэтгүй нээгдэх, утсанд суулгах хэсгийн харагдах тал. Хуулж авах ажлыг /sw.js хийнэ.
(function () {
  const can = "serviceWorker" in navigator && "caches" in window && window.isSecureContext;
  const installed = () => (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  let ready = false;
  let prompt = null;

  function paint() {
    const chip = document.getElementById("net-chip");
    if (chip) chip.hidden = navigator.onLine !== false;
    const box = document.getElementById("offline-box");
    if (!box) return;
    if (!can) { box.innerHTML = ""; return; }
    const state = navigator.onLine === false
      ? ["📴", "Одоо интернэтгүй байна", "Хичээл, дасгал, лаборатори ажиллана. Хийсэн дүн чинь интернэт орж ирэхэд илгээгдэнэ."]
      : ready
        ? ["✅", "Интернэтгүй үед ч нээгдэнэ", "Энэ төхөөрөмж дээр хадгалагдсан. Хийсэн дүн чинь интернэт орж ирэхэд илгээгдэнэ."]
        : ["📥", "Интернэтгүй нээхэд бэлдэж байна…", "Интернэттэй үед хуудсаа хаахгүй хэсэг хүлээгээрэй."];
    const how = installed() ? "" : prompt
      ? '<button type="button" class="btn btn-sm" id="install-btn">📱 Суулгах</button>'
      : "";
    const tip = !installed() && ios && !prompt ? '<p class="hint" style="margin:10px 0 0">📱 iPhone, iPad дээр суулгах: Safari-ийн «Хуваалцах» товч → «Add to Home Screen».</p>' : "";
    box.innerHTML = `<div class="card mb"><div class="card-body"><div class="item"><div class="item-icon">${state[0]}</div><div class="item-main"><div class="item-title">${state[1]}</div><div class="item-sub">${state[2]}</div></div>${how}</div>${tip}</div></div>`;
    const b = document.getElementById("install-btn");
    if (b) b.addEventListener("click", async () => { const p = prompt; prompt = null; p.prompt(); try { await p.userChoice; } catch { /* ignore */ } paint(); });
  }

  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); prompt = e; paint(); });
  window.addEventListener("appinstalled", () => { prompt = null; paint(); });
  window.addEventListener("offline", paint);
  window.addEventListener("online", () => { paint(); ask(); });

  // Хуулбарыг шинэчлүүлнэ. 9-р ангид даалгаврын зургийг ч татна (хэмнэлтийн горимд татахгүй).
  let images = () => false;
  function ask() {
    if (!can || navigator.onLine === false) return;
    const save = navigator.connection && navigator.connection.saveData;
    navigator.serviceWorker.ready.then((reg) => reg.active && reg.active.postMessage({ type: "fill", images: !save && images() }));
  }

  if (can) {
    navigator.serviceWorker.addEventListener("message", (e) => { if (e.data && e.data.type === "offline") { ready = e.data.ok; paint(); } });
    caches.open("mta-core-1").then((c) => c.match("/student")).then((hit) => { if (hit) { ready = true; paint(); } }).catch(() => {});
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").then(ask, () => {});
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    });
  }
  window.Offline = { paint, set wantImages(fn) { images = fn; } };
})();
