"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Ev, Frame, Msg, Run, StageName } from "@/lib/types";
import Recording from "./Recording";
import ReportView from "./Report";

type Listed = { id: string; query: string; status: string; score: number | null };
type StageState = { status: "todo" | "running" | "done" | "failed"; note: string };

const STAGES: { key: StageName; label: string; todo: string }[] = [
  { key: "plan", label: "Choose sources", todo: "Claude Opus 5.5 decides where the evidence is" },
  { key: "web", label: "Search the web", todo: "searches the chosen sources and reads the best pages" },
  { key: "linkedin", label: "Read LinkedIn", todo: "Claude Code opens LinkedIn in Chrome and reads the posts" },
  { key: "synthesis", label: "Draw the picture", todo: "competitors, pains, wants and gaps" },
];
const TRIES = [
  "An AI agent that watches competitor pricing pages and changelogs and alerts B2B SaaS product teams",
  "Voice notes that turn into structured CRM updates for field sales reps",
  "A Slack bot that answers customer-support questions from past tickets",
];

export default function Workspace() {
  const [runs, setRuns] = useState<Listed[]>([]);
  const [online, setOnline] = useState<boolean | null>(null);
  const [runId, setRunId] = useState<string | null>(null);
  const [run, setRun] = useState<Run | null>(null);
  const [events, setEvents] = useState<Ev[]>([]);
  const [frames, setFrames] = useState<Frame[]>([]);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [question, setQuestion] = useState("");
  const last = useRef(0);

  const loadRuns = useCallback(async () => {
    const r = await fetch("/api/runs").then((x) => x.json()).catch(() => null);
    if (!r) return;
    setRuns(r.runs);
    setOnline(r.worker_online);
  }, []);

  const open = useCallback((id: string | null) => {
    last.current = 0;
    setRunId(id);
    setRun(null);
    setEvents([]);
    setFrames([]);
    setMessages([]);
    window.history.replaceState(null, "", id ? `/app?run=${id}` : "/app");
  }, []);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("run");
    if (id) setRunId(id);
    loadRuns();
    const t = setInterval(loadRuns, 8000);
    return () => clearInterval(t);
  }, [loadRuns]);

  // the open run is polled while anything is still moving: the research itself, or an answer being written
  useEffect(() => {
    if (!runId) return;
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      const r = await fetch(`/api/runs/${runId}?after=${last.current}`).then((x) => (x.ok ? x.json() : null)).catch(() => null);
      if (stop) return;
      let moving = true;
      if (r) {
        setRun(r.run);
        setFrames(r.frames);
        setMessages(r.messages);
        setOnline(r.worker_online);
        if (r.events.length) {
          last.current = r.events[r.events.length - 1].id;
          setEvents((old) => [...old, ...r.events]);
        }
        const settled = r.run.status === "done" || r.run.status === "failed";
        moving = !settled || r.messages.some((m: Msg) => m.status === "queued" || m.status === "streaming");
        if (settled && !r.events.length) loadRuns();
      }
      timer = setTimeout(tick, moving ? 1000 : 4000);
    };
    tick();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [runId, loadRuns]);

  const ask = async (text: string) => {
    const query = text.trim();
    if (!query || sending) return;
    setSending(true);
    const r = await fetch("/api/runs", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query }) })
      .then((x) => x.json())
      .catch(() => null);
    setSending(false);
    if (r?.id) {
      setDraft("");
      open(r.id);
      loadRuns();
    }
  };

  const followUp = async () => {
    const content = question.trim();
    if (!content || !runId) return;
    setQuestion("");
    setMessages((m) => [...m, { id: -1, role: "user", content, status: "done" }, { id: -2, role: "assistant", content: "", status: "queued" }]);
    await fetch(`/api/runs/${runId}/messages`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ content }) });
  };

  const stages = useMemo(() => {
    const s = Object.fromEntries(STAGES.map((x) => [x.key, { status: "todo", note: x.todo } as StageState])) as Record<StageName, StageState>;
    for (const e of events) {
      if (e.kind === "stage") s[e.data.stage as StageName] = { status: e.data.status, note: e.data.note || s[e.data.stage as StageName].note };
      else if (e.kind === "search" && s.web.status === "running") s.web.note = `searching: ${e.data.query}`;
      else if (e.kind === "fetch" && s.web.status === "running") s.web.note = `reading ${e.data.domain}`;
      else if (e.kind === "browse" && s.linkedin.status === "running") s.linkedin.note = `${e.data.phase === "open" ? "opening" : "reading"} ${e.data.domain}`;
    }
    return s;
  }, [events]);

  const feed = useMemo(() => events.filter((e) => ["search", "hits", "fetch", "browse"].includes(e.kind)), [events]);
  // which chosen sources have actually turned up in the results so far
  const seen = useMemo(() => {
    const d = new Set<string>();
    for (const e of events) {
      if (e.kind === "hits") for (const r of e.data.results) d.add(r.domain);
      if (e.kind === "fetch" || e.kind === "browse") d.add(e.data.domain);
    }
    return d;
  }, [events]);
  const done = STAGES.filter((x) => stages[x.key].status === "done" || stages[x.key].status === "failed").length;
  const settled = run?.status === "done" || run?.status === "failed";
  const feedRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (feedRef.current && !settled) feedRef.current.scrollTop = feedRef.current.scrollHeight;
  }, [feed.length, settled]);

  return (
    <>
      <header className="hdr">
        <Link href="/" className="brand"><i className="sq" /> wish i knew</Link>
        <nav>
          <span className={`status ${online === null ? "" : online ? "up" : "down"}`}>
            {online === null ? "checking" : online ? "researcher online" : "researcher offline"}
          </span>
          <Link href="/demo" className="pill">Demo</Link>
          <button className="pill on" onClick={() => open(null)}>New question</button>
        </nav>
      </header>

      <div className="ws">
        <aside className="side">
          <p className="kicker">Asked before</p>
          <ul>
            {runs.map((r) => (
              <li key={r.id}>
                <button className={r.id === runId ? "on" : ""} onClick={() => open(r.id)}>
                  <span>{r.query}</span>
                  <i>{r.score ?? (r.status === "failed" ? "!" : "…")}</i>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <main className="main">
          {!runId ? (
            <section className="ask">
              <p className="kicker"><b>Ask the market</b></p>
              <h1>What do you want to <em>build</em>?</h1>
              <form className="composer" onSubmit={(e) => { e.preventDefault(); ask(draft); }}>
                <textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) ask(draft); }}
                  placeholder="Describe the feature or product, and who it is for."
                  autoFocus
                />
                <div>
                  <span className="kicker">Claude Opus 5.5 · web search · LinkedIn in Chrome</span>
                  <button className="pill go" disabled={!draft.trim() || sending}>{sending ? "Sending" : "Find out"}</button>
                </div>
              </form>
              <div className="tries">
                {TRIES.map((t) => <button key={t} onClick={() => setDraft(t)}>{t}</button>)}
              </div>
              {online === false && (
                <p className="warn">The researcher is offline. It runs on the builder&apos;s laptop; a question asked now waits in the queue until it is back.</p>
              )}
            </section>
          ) : !run ? (
            <p className="kicker">Loading</p>
          ) : (
            <>
              <p className="kicker"><b>The idea</b></p>
              <h1 className="q" style={{ marginTop: "0.75rem" }}>{run.query}</h1>

              <section className="block">
                <h2>
                  <span>Progress</span>
                  <span>{run.status === "queued" ? (online ? "queued" : "waiting for the researcher") : run.status === "failed" ? "failed" : settled ? "done" : `step ${Math.min(done + 1, 4)} of 4`}</span>
                </h2>
                <div className="rail">
                  {STAGES.map((x) => (
                    <div key={x.key} className={`step ${stages[x.key].status}`}>
                      <b>{x.label}</b>
                      <small>{stages[x.key].note}</small>
                    </div>
                  ))}
                </div>
                <div className="bar"><i style={{ width: `${(done / 4) * 100}%` }} /></div>
                {run.error && <p className="err">{run.error}</p>}
              </section>

              {run.plan && (
                <section className="block">
                  <h2><span>Sources Claude chose</span><span>{run.plan.sources.length} sources · {run.plan.linkedin_queries.length} LinkedIn searches</span></h2>
                  <ul className="srcs">
                    {run.plan.sources.map((s, i) => {
                      const hot = [...seen].some((d) => d.endsWith(s.domain.replace(/^www\./, "")));
                      return (
                        <li key={s.name} className={hot ? "hot" : ""} style={{ animationDelay: `${i * 70}ms` }}>
                          <b>{s.name}{hot && <i>read</i>}</b>
                          <small>{s.why}</small>
                        </li>
                      );
                    })}
                    <li className={frames.length ? "hot" : ""}>
                      <b>LinkedIn{frames.length > 0 && <i>read</i>}</b>
                      <small>{run.plan.linkedin_queries.join(" · ")}</small>
                    </li>
                  </ul>
                </section>
              )}

              {(feed.length > 0 || frames.length > 0) && (
                <section className="block">
                  <h2><span>{settled ? "The search, recorded" : "Live"}</span><span>{feed.filter((e) => e.kind === "search").length} searches · {frames.length} screens</span></h2>
                  <div className="live">
                    <div className="feed" ref={feedRef}>
                      {feed.map((e) =>
                        e.kind === "search" ? (
                          <div key={e.id} className="s"><i>search</i><span>{e.data.query}</span></div>
                        ) : e.kind === "hits" ? (
                          <div key={e.id} className="h">
                            <i>{e.data.results.length} found</i>
                            <span>
                              {e.data.results.slice(0, 4).map((r: { url: string; title: string; domain: string }, i: number) => (
                                <a key={i} href={r.url} target="_blank" rel="noreferrer">{i ? " · " : ""}{r.domain}</a>
                              ))}
                            </span>
                          </div>
                        ) : e.kind === "fetch" ? (
                          <div key={e.id} className="s"><i>read</i><span>{e.data.url}</span></div>
                        ) : e.data.phase === "open" ? (
                          <div key={e.id} className="b"><i>chrome</i><span>{e.data.url}</span></div>
                        ) : null,
                      )}
                    </div>
                    <Recording frames={frames} live={stages.linkedin.status === "running"} />
                  </div>
                </section>
              )}

              {run.report && <ReportView report={run.report} linkedin={run.linkedin} />}

              {run.report && (
                <section className="block">
                  <h2><span>Ask a follow-up</span><span>Claude Opus 5.5, from this research</span></h2>
                  <div className="chat">
                    {messages.map((m, i) => (
                      <div key={`${m.id}-${i}`} className={`msg ${m.role} ${m.status === "failed" ? "failed" : ""}`}>
                        {m.content}
                        {m.role === "assistant" && (m.status === "queued" || m.status === "streaming") && <i className="cur" />}
                      </div>
                    ))}
                  </div>
                  <form className="chatbox" onSubmit={(e) => { e.preventDefault(); followUp(); }}>
                    <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Which competitor is weakest on pricing? What should the first version leave out?" />
                    <button className="pill go" disabled={!question.trim()}>Ask</button>
                  </form>
                </section>
              )}
            </>
          )}
        </main>
      </div>
    </>
  );
}
