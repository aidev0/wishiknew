import { NextResponse } from "next/server";
import { q } from "@/lib/db";

export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f-]{36}$/i;

// A follow-up question. The answer row is queued here and written by the researcher as Claude streams it.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const content = typeof body?.content === "string" ? body.content.trim() : "";
  if (!UUID.test(id) || !content) return NextResponse.json({ error: "empty message" }, { status: 422 });
  const [run] = await q("select 1 from runs where id = $1", [id]);
  if (!run) return NextResponse.json({ error: "not found" }, { status: 404 });
  await q("insert into messages (run_id, role, content, status) values ($1, 'user', $2, 'done')", [id, content.slice(0, 4000)]);
  await q("insert into messages (run_id, role, content, status) values ($1, 'assistant', '', 'queued')", [id]);
  return NextResponse.json({ ok: true });
}
