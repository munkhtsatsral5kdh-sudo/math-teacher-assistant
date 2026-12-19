import { battle } from "@/lib/battle";
import { handle } from "@/lib/server";

export const dynamic = "force-dynamic";
export const POST = (req) => handle(req, (b) => battle(req, b));
