import { hits } from "@/lib/hits";
import { handle } from "@/lib/server";

export const dynamic = "force-dynamic";
export const POST = (req) => handle(req, (b) => hits(req, b));
