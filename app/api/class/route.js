import { classByCode, handle } from "@/lib/server";

export const dynamic = "force-dynamic";
export const POST = (req) => handle(req, (b) => classByCode(req, b.code));
