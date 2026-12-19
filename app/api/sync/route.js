import { handle, syncState, whoIs } from "@/lib/server";

export const dynamic = "force-dynamic";
export const POST = (req) => handle(req, async (b) => syncState(await whoIs(req), b));
