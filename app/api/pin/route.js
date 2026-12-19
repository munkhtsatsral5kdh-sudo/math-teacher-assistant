import { handle, HttpError, resetPin, whoIs } from "@/lib/server";

export const dynamic = "force-dynamic";
// Зөвхөн багш сурагчийн кодыг солино.
export const POST = (req) => handle(req, async (b) => {
  const who = await whoIs(req);
  if (!who || who.role !== "teacher") throw new HttpError(401, "login");
  return { pin: await resetPin(b.id) };
});
