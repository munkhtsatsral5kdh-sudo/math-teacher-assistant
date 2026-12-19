// Сайтыг интернэтгүй үед нээдэг хэсэг (service worker).
// Сурагчийн хуудас, нүүр, лабораторийг төхөөрөмжид хуулж авна. Багшийн хуудас, /api/-д огт оролцохгүй.
// Асуудал гарвал энэ файлыг дараах хоёр мөрөөр сольж гаргахад бүх төхөөрөмж дээр өөрөө унтарна:
//   self.addEventListener("install", () => self.skipWaiting());
//   self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.map((k) => caches.delete(k)))).then(() => self.registration.unregister())));
const CORE = "mta-core-1";
const IMG = "mta-img-1"; // зураг, фонт. Ижил нэртэй зургийг сольсон бол дугаарыг нь нэмнэ.
const PAGES = [
  { key: "/student", url: "/student/dashboard", mark: "/js/student.js" },
  { key: "/", url: "/", mark: "/student/dashboard" },
  { key: "/fizlab", url: "/fizlab", mark: "fl_results", files: ["/js/cloud.js"] },
];
const CDN = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"; // лабораторийн дүн илгээхэд хэрэгтэй
const FRESH = 30 * 60 * 1000;
const STAMP = "/__stamp";

self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(fill().catch(() => {})); });
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  await Promise.all((await caches.keys()).filter((k) => k.startsWith("mta-") && k !== CORE && k !== IMG).map((k) => caches.delete(k)));
  await self.clients.claim();
})()));

const pageOf = (path) => (path.startsWith("/student/") ? "/student" : path === "/" || path === "/fizlab" ? path : null);
const find = async (name, key) => (await caches.open(name)).match(key, { ignoreVary: true });

async function grab(url) {
  const r = await fetch(url, { cache: "no-cache" });
  if (!r.ok || r.redirected) throw new Error(`${url} ${r.status}`);
  if (/\.js(\?|$)/.test(url) && !/javascript/.test(r.headers.get("content-type") || "")) throw new Error(url);
  return r;
}

// Шинэ хувилбарыг бүтнээр нь татаж дууссаны дараа л солино. Дундуур нь тасарвал хуучин нь хэвээр үлдэнэ.
let filling = null;
function fill() {
  filling ||= doFill().finally(() => { filling = null; });
  return filling;
}
async function doFill() {
  const core = await caches.open(CORE);
  const first = await (await grab(PAGES[0].url)).text();
  const old = await core.match(PAGES[0].key);
  const stamp = await core.match(STAMP);
  if (old && stamp && Date.now() - Number(await stamp.text()) < FRESH && (await old.text()) === first) return;

  const pages = [];
  const files = new Set();
  for (const p of PAGES) {
    const text = p === PAGES[0] ? first : await (await grab(p.url)).text();
    if (!text.includes(p.mark)) throw new Error(`page ${p.url}`); // өөр сүлжээний нэвтрэх хуудас байж магадгүй
    pages.push([p.key, text]);
    (p.files || [...text.matchAll(/(?:src|href)="(\/[^"]+\.(?:js|css|png|webp|svg|json)(?:\?[^"]*)?)"/g)].map((m) => m[1])).forEach((u) => files.add(u));
  }
  const list = [...files];
  const got = new Map();
  for (let i = 0; i < list.length; i += 6) {
    await Promise.all(list.slice(i, i + 6).map(async (u) => { const r = await grab(u); got.set(u, new Response(await r.blob(), { headers: { "content-type": r.headers.get("content-type") || "" } })); }));
  }
  for (const [u, r] of got) await core.put(u, r);
  for (const [k, text] of pages) await core.put(k, new Response(text, { headers: { "content-type": "text/html; charset=utf-8" } }));
  await core.put(STAMP, new Response(String(Date.now())));
  const keep = new Set([...list, ...PAGES.map((p) => p.key), STAMP, CDN]);
  for (const req of await core.keys()) {
    const u = new URL(req.url);
    if (!keep.has(u.origin === self.location.origin ? u.pathname + u.search : req.url)) await core.delete(req);
  }
  try {
    const r = await fetch(CDN, { mode: "cors", credentials: "omit" });
    if (r.ok) await core.put(CDN, new Response(await r.blob(), { headers: { "content-type": "application/javascript" } }));
  } catch { /* дараа дахин оролдоно */ }
}

// 9-р ангийн даалгаврын зургууд (сангийн файлуудаас нэрсийг нь олно)
async function fillImages() {
  const core = await caches.open(CORE);
  const img = await caches.open(IMG);
  const urls = new Set();
  for (const req of await core.keys()) {
    if (!/\/js\/(stbank|geval|nunit)\.js/.test(req.url)) continue;
    const text = await (await core.match(req)).text();
    for (const m of text.matchAll(/\/?((?:stbank|geval|nunit)\/[^"'\s)]+\.(?:png|jpe?g|webp|svg|gif))/g)) urls.add(`/${m[1]}`);
  }
  const todo = [];
  for (const u of urls) if (!(await img.match(u))) todo.push(u);
  for (let i = 0; i < todo.length; i += 4) {
    await Promise.all(todo.slice(i, i + 4).map(async (u) => { const r = await fetch(u); if (r.ok) await img.put(u, r); }));
  }
}

self.addEventListener("message", (e) => {
  if (!e.data || e.data.type !== "fill") return;
  e.waitUntil((async () => {
    let ok = true;
    try { await fill(); } catch { ok = Boolean(await find(CORE, "/student")); }
    if (e.source) e.source.postMessage({ type: "offline", ok });
    if (ok && e.data.images) await fillImages().catch(() => {});
  })());
});

// Сүлжээ түрүүлнэ. 2.5 секундэд хариу ирэхгүй, эсвэл тасарсан бол хуулбарыг нээнэ.
async function openPage(e, key) {
  const copy = await find(CORE, key);
  if (key === "/fizlab" && copy) { e.waitUntil(fill().catch(() => {})); return copy; } // том хуудас тул хуулбараас шууд
  const net = fetch(e.request);
  if (!copy) return net;
  const good = net.then((r) => (r.status >= 500 ? copy : r), () => copy);
  return Promise.race([good, new Promise((res) => { setTimeout(() => res(copy), 2500); })]);
}
async function cacheFirst(name, req, opts) {
  const hit = await find(name, req);
  if (hit) return hit;
  const r = await fetch(opts ? new Request(req.url, opts) : req);
  if (r.ok && r.status === 200) { const c = await caches.open(name); c.put(req, r.clone()).catch(() => {}); }
  return r;
}

self.addEventListener("fetch", (e) => {
  const { request } = e;
  if (request.method !== "GET") return;
  const u = new URL(request.url);
  if (u.origin === self.location.origin) {
    if (u.pathname.startsWith("/api/") || u.pathname.startsWith("/teacher")) return;
    if (request.mode === "navigate") {
      const key = pageOf(u.pathname);
      if (key) e.respondWith(openPage(e, key));
    } else if (/^\/(stbank|geval|nunit)\//.test(u.pathname)) {
      e.respondWith(cacheFirst(IMG, request));
    } else if (/\.(js|css|png|webp|svg|json)$/.test(u.pathname) && u.pathname !== "/sw.js") {
      e.respondWith(find(CORE, request).then((hit) => hit || fetch(request)));
    }
  } else if (request.url === CDN) {
    e.respondWith(find(CORE, CDN).then((hit) => hit || fetch(request)));
  } else if (u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com") {
    e.respondWith(cacheFirst(IMG, request, { mode: "cors", credentials: "omit" }));
  }
});
