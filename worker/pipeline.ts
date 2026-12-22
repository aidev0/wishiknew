import type Anthropic from "@anthropic-ai/sdk";
import { q } from "../lib/db";
import type { LinkedIn, Plan, Report, StageName } from "../lib/types";
import { browse } from "./chrome";
import { research, structured } from "./claude";
import { PLAN_SCHEMA, REPORT_SCHEMA } from "./schemas";

const TODAY = () => new Date().toISOString().slice(0, 10);

const PLAN_SYSTEM = `You plan market research for a founder who wants to know what the market wants before building.
Given a product or feature idea, decide where the evidence is. Choose the 5 to 8 sources most worth reading for
THIS idea, and say in one short sentence why each earns its place. Candidates include TechCrunch, Hacker News,
Reddit (name the subreddits), Product Hunt, G2, Capterra, Indie Hackers, X, GitHub issues, Stack Overflow, app
store reviews, YouTube, trade press and niche communities for the audience, but pick by fit, not from habit: a
developer tool lives on Hacker News and GitHub, a tool for dentists does not. For each source give 1 to 3 search
queries (plain keywords; the researcher adds site: filters). Then write 3 LinkedIn post searches (2 to 5 words
each, the way a practitioner would phrase the problem, not the solution), up to 2 public pages worth opening in a
browser to see first-hand (for example a Hacker News search results page such as
https://hn.algolia.com/?q=keywords, a competitor's pricing page, a subreddit search), and the competitors you
already suspect exist. restated: the idea in one plain sentence. audience: who would pay for it.`;

const WEB_SYSTEM = `You are a market researcher. A founder is deciding whether to build something; find out what
the market says. Use web search across the sources in the plan (site: filters help), follow the strongest leads,
and fetch a page when the snippet is not enough. Look for, in this order: people describing the pain in their own
words; what they use today and what they dislike about it; competitors, their pricing, funding and traction;
what buyers ask for that nobody ships; signs that demand is rising or falling. Prefer the last 18 months.

Finish with findings in markdown, dense and specific, each point followed by its source URL:
## Competitors (name, URL, what it does, pricing, traction, where users complain)
## Pains (who has it, how bad, short verbatim quotes under 20 words with the URL)
## What customers want
## Demand signals (for and against)
## Sources (which were rich, which were empty)
Report what you found, including that a source had nothing. Do not invent numbers or quotes.`;

const REPORT_SYSTEM = `You turn market research into a verdict a founder can act on. You get the idea, the web
findings and what a browser session read on LinkedIn. Use only what the research supports; if evidence is thin,
say so in the summary and score accordingly.

headline: one sentence, the answer. demand_score: 0 to 100, how strongly the market is asking for this now.
verdict: build, build_narrower (real demand, but only for a tighter wedge) or dont_build.
summary: 3 to 4 sentences.
competitors: up to 9. overlap 0-100 is how directly they already solve this exact problem; traction 0-100 is how
entrenched they are (users, revenue, funding, mindshare). what, strength, weakness: one short sentence each.
pains: up to 8, the worst first. intensity 1-10. mentions is how many separate people or threads raised it in the
research. quote: verbatim from the research, under 20 words, or empty if none. source is the site or person,
url its link, channel says whether it came from the web research or from LinkedIn.
wants: up to 6 things customers ask for, strength 1-10, evidence in one sentence.
insights: up to 6 non-obvious things, each marked web, linkedin or both, with why it matters for the build.
gaps: up to 4 openings nobody serves well, why each is still open, and the first step to test it this week.
sources: every source that was read, with channel, signal 1-10 (how much real evidence it held) and one takeaway.`;

async function event(runId: string, kind: string, data: Record<string, unknown> = {}) {
  await q("insert into events (run_id, kind, data) values ($1, $2, $3)", [runId, kind, JSON.stringify(data)]);
}
const stage = (runId: string, name: StageName, status: "running" | "done" | "failed", note = "") =>
  event(runId, "stage", { stage: name, status, note });

function domainOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

async function webStage(runId: string, query: string, plan: Plan): Promise<string> {
  await stage(runId, "web", "running", "searching the sources");
  // blocks arrive from a stream callback; writes are chained so the feed keeps their order
  let chain: Promise<unknown> = Promise.resolve();
  const push = (kind: string, data: Record<string, unknown>) => {
    chain = chain.then(() => event(runId, kind, data)).catch(() => {});
  };
  const onBlock = (b: Anthropic.Beta.BetaContentBlock) => {
    const block = b as unknown as Record<string, any>;
    if (block.type === "server_tool_use") {
      if (block.name === "web_search" && block.input?.query) push("search", { query: String(block.input.query) });
      else if (block.name === "web_fetch" && block.input?.url) push("fetch", { url: String(block.input.url), domain: domainOf(String(block.input.url)) });
    } else if (block.type === "web_search_tool_result" && Array.isArray(block.content)) {
      const results = block.content
        .filter((r: any) => r?.url)
        .slice(0, 8)
        .map((r: any) => ({ title: String(r.title ?? r.url), url: String(r.url), domain: domainOf(String(r.url)) }));
      if (results.length) push("hits", { results });
    }
  };
  const findings = await research(
    WEB_SYSTEM,
    `Today is ${TODAY()}.\n\nThe idea: ${query}\n\nThe research plan:\n${JSON.stringify(plan, null, 2)}`,
    onBlock,
  );
  await chain;
  await q("update runs set findings = $2 where id = $1", [runId, findings]);
  await stage(runId, "web", "done", "findings written");
  return findings;
}

async function linkedinStage(runId: string, query: string, plan: Plan): Promise<LinkedIn | null> {
  await stage(runId, "linkedin", "running", "opening Chrome");
  try {
    const out = await browse(query, plan, async (e) => {
      if (e.type === "open") await event(runId, "browse", { phase: "open", url: e.url, domain: domainOf(e.url) });
      else if (e.type === "note") await event(runId, "note", { stage: "linkedin", text: e.text });
      else {
        const [row] = await q<{ id: number }>(
          "insert into frames (run_id, url, media_type, image) values ($1, $2, $3, $4) returning id",
          [runId, e.url, e.mediaType, e.data],
        );
        await event(runId, "browse", { phase: "shot", url: e.url, domain: e.url ? domainOf(e.url) : "", frame: Number(row.id) });
      }
    });
    if (out) await q("update runs set linkedin = $2 where id = $1", [runId, JSON.stringify(out)]);
    const n = out?.posts.length ?? 0;
    await stage(runId, "linkedin", "done", out && !out.signed_in ? "LinkedIn asked to sign in; read the open pages only" : `${n} post${n === 1 ? "" : "s"} kept`);
    return out;
  } catch (err) {
    // the browser is the fragile part: the run goes on with the web research alone
    await stage(runId, "linkedin", "failed", err instanceof Error ? err.message : String(err));
    return null;
  }
}

export async function runPipeline(runId: string, query: string) {
  try {
    await stage(runId, "plan", "running", "Claude Opus 5.5 is choosing where to look");
    const plan = await structured<Plan>(PLAN_SYSTEM, `Today is ${TODAY()}.\n\nThe idea: ${query}`, PLAN_SCHEMA, "low");
    await q("update runs set plan = $2 where id = $1", [runId, JSON.stringify(plan)]);
    await event(runId, "plan", plan);
    await stage(runId, "plan", "done", `${plan.sources.length} sources chosen`);

    const [findings, linkedin] = await Promise.all([webStage(runId, query, plan), linkedinStage(runId, query, plan)]);

    await stage(runId, "synthesis", "running", "weighing the evidence");
    const report = await structured<Report>(
      REPORT_SYSTEM,
      `Today is ${TODAY()}.\n\nThe idea: ${query}\n\nPlan:\n${JSON.stringify(plan)}\n\n# Web findings\n${findings}\n\n# LinkedIn (read in a browser session)\n${
        linkedin ? JSON.stringify(linkedin, null, 2) : "The browser session did not return anything; there is no LinkedIn evidence."
      }`,
      REPORT_SCHEMA,
      "medium",
    );
    await q("update runs set report = $2, status = 'done', finished_at = now() where id = $1", [runId, JSON.stringify(report)]);
    await stage(runId, "synthesis", "done", "report ready");
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[run ${runId}]`, err);
    await q("update runs set status = 'failed', error = $2, finished_at = now() where id = $1", [runId, message]).catch(() => {});
    await event(runId, "error", { message }).catch(() => {});
  }
}
