// The researcher. Runs on the operator's laptop: it takes queued runs and queued chat messages out of Supabase,
// does the work with Claude Opus 5.5 and the operator's Chrome, and writes progress back as it goes. The web
// app (local or on Heroku) only reads and writes the database.
import type Anthropic from "@anthropic-ai/sdk";
import { q } from "../lib/db";
import { chat } from "./claude";
import { runPipeline } from "./pipeline";

const TICK_MS = 1000;
let busy = false; // one research run at a time: there is one Chrome

async function claimRun() {
  if (busy) return;
  const [run] = await q<{ id: string; query: string }>(
    `update runs set status = 'running', started_at = now()
     where id = (select id from runs where status = 'queued' order by created_at limit 1 for update skip locked)
     returning id, query`,
  );
  if (!run) return;
  busy = true;
  console.log(`[run ${run.id}] ${run.query}`);
  runPipeline(run.id, run.query).finally(() => {
    busy = false;
    console.log(`[run ${run.id}] finished`);
  });
}

const CHAT_SYSTEM = `You are the analyst who ran this market research. Answer the founder's follow-up questions
from the research below: be direct, cite the source or link a claim rests on, and say plainly when the research
does not cover something. Short paragraphs, no headings unless asked.`;

async function claimMessage() {
  const [msg] = await q<{ id: number; run_id: string }>(
    `update messages set status = 'streaming'
     where id = (select id from messages where status = 'queued' order by id limit 1 for update skip locked)
     returning id, run_id`,
  );
  if (!msg) return;
  (async () => {
    const [run] = await q<{ query: string; findings: string | null; linkedin: unknown; report: unknown }>(
      "select query, findings, linkedin, report from runs where id = $1",
      [msg.run_id],
    );
    const history = await q<{ role: "user" | "assistant"; content: string }>(
      "select role, content from messages where run_id = $1 and id < $2 and status = 'done' order by id",
      [msg.run_id, msg.id],
    );
    const messages: Anthropic.Beta.BetaMessageParam[] = history.filter((m) => m.content).map((m) => ({ role: m.role, content: m.content }));
    const system = `${CHAT_SYSTEM}\n\n# The idea\n${run.query}\n\n# Report\n${JSON.stringify(run.report)}\n\n# Web findings\n${run.findings ?? ""}\n\n# LinkedIn\n${JSON.stringify(run.linkedin)}`;
    let last = 0;
    const answer = await chat(system, messages, (soFar) => {
      if (Date.now() - last < 350) return;
      last = Date.now();
      q("update messages set content = $2 where id = $1 and status = 'streaming'", [msg.id, soFar]).catch(() => {});
    });
    await q("update messages set content = $2, status = 'done' where id = $1", [msg.id, answer]);
  })().catch(async (err) => {
    console.error(`[message ${msg.id}]`, err);
    await q("update messages set status = 'failed', content = $2 where id = $1", [msg.id, err instanceof Error ? err.message : String(err)]).catch(() => {});
  });
}

async function main() {
  // a run that was mid-flight when the worker last stopped cannot be resumed
  await q("update runs set status = 'failed', error = 'the researcher was restarted mid-run', finished_at = now() where status = 'running'");
  await q("update messages set status = 'failed', content = 'the researcher was restarted' where status = 'streaming'");
  console.log("researcher online");
  let n = 0;
  for (;;) {
    try {
      if (n++ % 5 === 0) await q("insert into worker (id, seen_at) values (1, now()) on conflict (id) do update set seen_at = now()");
      await claimRun();
      await claimMessage();
    } catch (err) {
      console.error("tick failed", err);
    }
    await new Promise((r) => setTimeout(r, TICK_MS));
  }
}

main();
