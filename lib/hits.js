// Хандалтын тоолуур. Нэг төхөөрөмжийг өдөрт нэг удаа тоолно (давхардлыг public/js/hits.js шүүнэ).
// Тоог app_try хүснэгтийн take_try функцээр нэмдэг: олон хүн зэрэг орсон ч тоо алдагдахгүй. Нэр, хаяг хадгалахгүй.
import { ipKey, rest, takeTry } from "@/lib/server";

const KEEP = 52560000; // минут, 100 жил
const dayOf = (t) => new Date(t + 8 * 3600e3).toISOString().slice(0, 10); // Улаанбаатарын цаг
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|vercel|curl|wget|python/i;
const add = (key) => rest("rpc/take_try", { method: "POST", body: { k: key, mins: KEEP } });

async function read() {
  const rows = await rest("app_try?select=key,n,until&key=like.hit:*&order=key.desc&limit=40");
  const by = Object.fromEntries(rows.map((r) => [r.key, r]));
  const n = (k) => (by[k] ? by[k].n : 0);
  const total = by["hit:total"];
  const week = Array.from({ length: 7 }, (_, i) => dayOf(Date.now() - (6 - i) * 86400e3)).map((d) => ({ d, n: n(`hit:d:${d}`) }));
  return { total: n("hit:total"), devices: n("hit:visitors"), today: week[6].n, week, since: total ? dayOf(new Date(total.until).getTime() - KEEP * 60000) : null };
}

export async function hits(req, { visit, first }) {
  if (visit === true && !BOT.test(req.headers.get("user-agent") || "bot")) {
    let ok = true;
    // Нэг сүлжээнээс өдөрт 300-аас олон бол зохиомол гэж үзэж нэмэхгүй (сургуулийн 26 таблет багтана)
    try { await takeTry(`h:${ipKey(req)}`, 300, 1440); } catch (e) { if (e.status !== 429) throw e; ok = false; }
    if (ok) await Promise.all([add("hit:total"), add(`hit:d:${dayOf(Date.now())}`), ...(first === true ? [add("hit:visitors")] : [])]);
  }
  return read();
}
