import { handle, labResults, saveLabs, whoIs } from "@/lib/server";

export const dynamic = "force-dynamic";
// Багш: бүх лабораторийн дүнг авна. Сурагч: өөрийн төхөөрөмж дээрх дүнгээ илгээнэ.
export const POST = (req) => handle(req, async (b) => {
  const who = await whoIs(req);
  return who && who.role === "student" ? saveLabs(who, b) : labResults(who);
});
