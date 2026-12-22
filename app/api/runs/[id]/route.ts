import { NextResponse } from "next/server";
import { q } from "@/lib/db";

export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f-]{36}$/i;

// One poll gives the page everything that changed: the run, the events after the last one it has, every frame
// of the recording, the follow-up chat, and whether the researcher on the laptop is online.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ error: "not found" }, { status: 404 });
  const after = Number(new URL(req.url).searchParams.get("after") ?? 0) || 0;
  const [runs, events, frames, messages, worker] = await Promise.all([
    q("select id, query, status, plan, linkedin, report, error, created_at, started_at, finished_at from runs where id = $1", [id]),
    q("select id::int, kind, data, created_at from events where run_id = $1 and id > $2 order by id", [id, after]),
    q("select id::int, url from frames where run_id = $1 order by id", [id]),
    q("select id::int, role, content, status from messages where run_id = $1 order by id", [id]),
    q<{ online: boolean }>("select seen_at > now() - interval '20 seconds' as online from worker where id = 1"),
  ]);
  if (!runs[0]) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ run: runs[0], events, frames, messages, worker_online: worker[0]?.online ?? false });
}
