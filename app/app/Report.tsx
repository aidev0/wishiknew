"use client";

import { useEffect, useState } from "react";
import type { Competitor, LinkedIn, Report } from "@/lib/types";

const VERDICT = { build: "Build it", build_narrower: "Build it narrower", dont_build: "Don't build this" } as const;
const KIND_COLOR: Record<Competitor["kind"], string> = {
  incumbent: "var(--ink)", startup: "var(--green)", open_source: "var(--blue)", adjacent: "var(--muted)",
};
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

function Score({ value }: { value: number }) {
  // counts up once, so the number lands instead of appearing
  const [shown, setShown] = useState(0);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min((t - t0) / 900, 1);
      setShown(Math.round(value * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  const r = 46;
  const c = 2 * Math.PI * r;
  return (
    <div className="score">
      <svg viewBox="0 0 100 100" aria-hidden>
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--line)" strokeWidth="3" />
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--green)" strokeWidth="3" strokeDasharray={`${(shown / 100) * c} ${c}`} />
      </svg>
      <div><b>{shown}</b><small>demand / 100</small></div>
    </div>
  );
}

/** Competitors on two axes: how directly they solve this problem, and how entrenched they are. */
export function CompetitorMap({ competitors }: { competitors: Competitor[] }) {
  const W = 560, H = 400, L = 40, R = 16, T = 20, B = 40;
  const x = (v: number) => L + (clamp(v, 0, 100) / 100) * (W - L - R);
  const y = (v: number) => H - B - (clamp(v, 0, 100) / 100) * (H - T - B);
  // a label sits right of its dot, or left of it near the right edge. Where two would collide, the later one
  // moves away from the nearer edge of the plot (up in the bottom half, down in the top half) on a short leader.
  const placed: { lx: number; ly: number; left: boolean }[] = [];
  const pts = [...competitors].sort((a, b) => b.traction - a.traction).map((c) => {
    const px = x(c.overlap);
    const cy = y(c.traction);
    const left = px > W - 190;
    const dir = cy > (T + H - B) / 2 ? -1 : 1;
    let ly = cy;
    for (let i = 0; i < 12 && placed.some((p) => p.left === left && Math.abs(p.lx - px) < 150 && Math.abs(p.ly - ly) < 16); i++) ly += 16 * dir;
    placed.push({ lx: px, ly, left });
    return { c, px, cy, ly, left };
  });
  return (
    <div className="map">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Competitor map">
        <rect x={x(50)} y={T} width={x(100) - x(50)} height={y(50) - T} fill="var(--red)" opacity=".06" />
        <rect x={x(50)} y={y(50)} width={x(100) - x(50)} height={y(0) - y(50)} fill="var(--green)" opacity=".06" />
        <line x1={L} y1={y(50)} x2={W - R} y2={y(50)} stroke="var(--line)" />
        <line x1={x(50)} y1={T} x2={x(50)} y2={H - B} stroke="var(--line)" />
        <line x1={L} y1={H - B} x2={W - R} y2={H - B} stroke="var(--faint)" />
        <line x1={L} y1={T} x2={L} y2={H - B} stroke="var(--faint)" />
        <text x={x(50) + 6} y={T + 14}>head-on and strong</text>
        <text x={x(50) + 6} y={y(50) + 14} style={{ fill: "var(--green)" }}>direct but weak: beatable</text>
        <text x={L + 6} y={T + 14}>big, but solving something else</text>
        <text x={(L + W - R) / 2} y={H - 12} textAnchor="middle">solves this exact problem →</text>
        <text transform={`translate(14 ${(T + H - B) / 2}) rotate(-90)`} textAnchor="middle">entrenched →</text>
        {pts.map(({ c, px, cy, ly, left }) => {
          return (
            <g key={c.name}>
              {ly !== cy && <line x1={px} y1={cy} x2={px + (left ? -8 : 8)} y2={ly} stroke="var(--faint)" />}
              <circle cx={px} cy={cy} r={6} fill={KIND_COLOR[c.kind]} stroke="var(--soft)" strokeWidth="2">
                <title>{`${c.name}: ${c.what}`}</title>
              </circle>
              <text className="nm" x={px + (left ? -11 : 11)} y={ly + 4} textAnchor={left ? "end" : "start"}>{c.name}</text>
            </g>
          );
        })}
      </svg>
      <div className="legend">
        {(Object.keys(KIND_COLOR) as Competitor["kind"][]).filter((k) => competitors.some((c) => c.kind === k)).map((k) => (
          <span key={k}><i style={{ background: KIND_COLOR[k] }} />{k.replace("_", " ")}</span>
        ))}
      </div>
    </div>
  );
}

function Meter({ value, cls }: { value: number; cls?: string }) {
  const [w, setW] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setW(clamp(value, 0, 10) * 10), 60);
    return () => clearTimeout(t);
  }, [value]);
  return <div className="meter"><i className={cls} style={{ width: `${w}%` }} /></div>;
}

const link = (url: string, label: string) =>
  url?.startsWith("http") ? <a href={url} target="_blank" rel="noreferrer">{label}</a> : <>{label}</>;

export default function ReportView({ report, linkedin }: { report: Report; linkedin: LinkedIn | null }) {
  const sources = [...report.sources].sort((a, b) => b.signal - a.signal);
  const posts = linkedin?.posts ?? [];
  return (
    <>
      <section className="block">
        <h2><span>Verdict</span><span>from {report.sources.length} sources</span></h2>
        <div className="verdict">
          <Score value={report.demand_score} />
          <div>
            <span className={`tag ${report.verdict}`}>{VERDICT[report.verdict]}</span>
            <h3>{report.headline}</h3>
            <p>{report.summary}</p>
          </div>
        </div>
      </section>

      <div className="two">
        <section className="block">
          <h2><span>Competitors</span><span>{report.competitors.length} found</span></h2>
          <CompetitorMap competitors={report.competitors} />
        </section>
        <section className="block">
          <h2><span>Where it hurts</span><span>intensity · mentions</span></h2>
          <ul className="rows">
            {report.pains.map((p) => (
              <li key={p.pain}>
                <div className="top"><b>{p.pain}</b><span>{p.intensity}/10 · {p.mentions}×</span></div>
                <Meter value={p.intensity} cls={p.channel === "linkedin" ? "linkedin" : ""} />
                {p.quote && <q>{p.quote}</q>}
                <small>{p.who} · {link(p.url, p.source)}</small>
              </li>
            ))}
          </ul>
          <div className="legend" style={{ borderTop: 0, paddingInline: 0 }}>
            <span><i style={{ background: "var(--ink)" }} />from the web</span>
            <span><i style={{ background: "var(--blue)" }} />from LinkedIn</span>
          </div>
        </section>
      </div>

      <section className="block">
        <h2><span>Who is already there</span><span>overlap · traction</span></h2>
        <div className="tbl">
          <table>
            <thead><tr><th>Competitor</th><th>What it does</th><th>Strong at</th><th>Weak at</th><th>Overlap</th><th>Traction</th></tr></thead>
            <tbody>
              {[...report.competitors].sort((a, b) => b.overlap - a.overlap).map((c) => (
                <tr key={c.name}>
                  <td>{link(c.url, c.name)}</td>
                  <td className="m">{c.what}</td>
                  <td className="m">{c.strength}</td>
                  <td>{c.weakness}</td>
                  <td>{c.overlap}</td>
                  <td>{c.traction}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="two">
        <section className="block">
          <h2><span>What customers want</span><span>strength</span></h2>
          <ul className="rows">
            {report.wants.map((w) => (
              <li key={w.want}>
                <div className="top"><b>{w.want}</b><span>{w.strength}/10</span></div>
                <Meter value={w.strength} cls="hot" />
                <small>{w.evidence} {w.url?.startsWith("http") && <>({link(w.url, "source")})</>}</small>
              </li>
            ))}
          </ul>
        </section>
        <section className="block">
          <h2><span>Where the evidence was</span><span>signal</span></h2>
          <ul className="rows">
            {sources.map((s) => (
              <li key={s.name + s.url}>
                <div className="top"><b>{link(s.url, s.name)}</b><span>{s.signal}/10</span></div>
                <Meter value={s.signal} cls={s.channel === "linkedin" ? "linkedin" : ""} />
                <small>{s.takeaway}</small>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="block">
        <h2><span>Insights</span><span>web and LinkedIn</span></h2>
        <div className="cards">
          {report.insights.map((i) => (
            <div key={i.insight}>
              <span className={`dt ${i.channel}`}>{i.channel === "both" ? "web + linkedin" : i.channel}</span>
              <b>{i.insight}</b>
              <p>{i.why_it_matters}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="block">
        <h2><span>Gaps nobody serves</span><span>and what to test first</span></h2>
        <div className="cards">
          {report.gaps.map((g) => (
            <div key={g.gap} className="on">
              <span className="dt">Opening</span>
              <b>{g.gap}</b>
              <p>{g.why_open}</p>
              <p><em>This week:</em> {g.first_step}</p>
            </div>
          ))}
        </div>
      </section>

      {posts.length > 0 && (
        <section className="block">
          <h2><span>Read on LinkedIn</span><span>{posts.length} posts</span></h2>
          <div className="posts">
            {posts.map((p, i) => (
              <a key={i} href={p.url?.startsWith("http") ? p.url : undefined} target="_blank" rel="noreferrer">
                <b>{p.author}</b>
                <small>{p.role}</small>
                <p>{p.text}</p>
                <i>{p.reactions} reactions · {p.comments} comments · “{p.query}”</i>
              </a>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
