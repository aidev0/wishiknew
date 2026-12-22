import { NextResponse } from "next/server";
import { q } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const [runs, worker] = await Promise.all([
    q(`select id, query, status, created_at, (report->>'demand_score')::int as score, report->>'verdict' as verdict
       from runs order by created_at desc limit 40`),
    q<{ online: boolean }>("select seen_at > now() - interval '20 seconds' as online from worker where id = 1"),
  ]);
  return NextResponse.json({ runs, worker_online: worker[0]?.online ?? false });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const query = typeof body?.query === "string" ? body.query.trim() : "";
  if (!query) return NextResponse.json({ error: "say what you want to build" }, { status: 422 });
  const [run] = await q<{ id: string }>("insert into runs (query) values ($1) returning id", [query.slice(0, 2000)]);
  return NextResponse.json({ id: run.id });
}
