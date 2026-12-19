import { handle, loginStudent, loginTeacher } from "@/lib/server";

export const dynamic = "force-dynamic";
export const POST = (req) => handle(req, (b) => (b.role === "teacher" ? loginTeacher(req, b.password) : loginStudent(b.code, b.id, b.pin)));
