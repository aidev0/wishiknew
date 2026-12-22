"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import "./demo.css";
import { COMPETITORS, HEADLINE, LINKEDIN_SEARCHES, PAINS, POSTS, QUERY, SCORE, SEARCHES, SOURCES, STATS, VERDICT, WEDGE } from "./data";

const LENGTH = 60;
// each scene: when it starts, and its label on the timeline
const SCENES = [
  { at: 0, name: "The wish" },
  { at: 7, name: "Ask" },
  { at: 15.5, name: "Sources" },
  { at: 24.5, name: "Research" },
  { at: 36.5, name: "Competitors" },
  { at: 45, name: "Pains" },
  { at: 51.5, name: "Verdict" },
  { at: 56.5, name: "" },
];
const ease = (k: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 3);

export default function Demo() {
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(true);
  const clock = useRef({ t: 0, last: 0 });

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    clock.current.last = performance.now();
    const tick = (now: number) => {
      const c = clock.current;
      c.t = Math.min(LENGTH, c.t + (now - c.last) / 1000);
      c.last = now;
      setT(c.t);
      if (c.t >= LENGTH) setPlaying(false);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const seek = (to: number) => {
    clock.current.t = to;
    setT(to);
  };
  const toggle = () => {
    if (t >= LENGTH) seek(0);
    setPlaying((p) => (t >= LENGTH ? true : !p));
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " ") {
        e.preventDefault();
        toggle();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const scene = SCENES.reduce((n, s, i) => (t >= s.at ? i : n), 0);
  const live = (i: number) => (scene === i ? "sc live" : "sc");
  const since = (i: number) => t - SCENES[i].at; // seconds into scene i
  const shown = (i: number, after: number) => (since(i) >= after ? "in" : "");

  const typed = QUERY.slice(0, Math.max(0, Math.floor((since(1) - 0.8) * 24)));
  const pressed = since(1) > 7.4;
  const searchesShown = Math.max(0, Math.min(SEARCHES.length, Math.floor((since(3) - 0.6) / 1.05)));
  const liSearch = LINKEDIN_SEARCHES[Math.max(0, Math.min(2, Math.floor((since(3) - 1) / 3.6)))];
  const postsShown = Math.max(0, Math.min(POSTS.length, Math.floor((since(3) - 1.6) / 3.2) + 1));
  const k = ease((since(3) - 0.6) / 10.5);
  const score = Math.round(SCORE * ease((since(6) - 0.4) / 1.4));
  const r = 46, c = 2 * Math.PI * r;

  // the competitor map, in the stage's own coordinates
  const W = 100, H = 56;
  const px = (v: number) => 6 + (v / 100) * (W - 9);
  const py = (v: number) => H - 6 - (v / 100) * (H - 10);

  return (
    <div className="dm">
      <div className="dm-stage" onClick={toggle} role="button" aria-label={playing ? "Pause" : "Play"}>
        {/* 1 · the wish */}
        <section className={live(0)}>
          <p className="kick"><i /> wish i knew</p>
          <p className={`big ${shown(0, 0.5)}`}>I wish I knew what the market wants <em>before building</em><span className="dot" /></p>
          <p className={`lede ${shown(0, 3.4)}`}>So ask it. Sixty seconds on how.</p>
        </section>

        {/* 2 · ask */}
        <section className={live(1)}>
          <p className="kick"><b>01</b> Describe what you want to build</p>
          <div className={`box ${pressed ? "sent" : ""}`}>
            <p className="type">{typed}<i className="cur" /></p>
            <div><span>Claude Opus 5.5 · web search · LinkedIn in Chrome</span><b className={pressed ? "down" : ""}>Find out</b></div>
          </div>
        </section>

        {/* 3 · sources */}
        <section className={live(2)}>
          <p className="kick"><b>02</b> Claude Opus 5.5 decides which sources are worth reading</p>
          <ul className="chips">
            {SOURCES.map(([name, why], i) => (
              <li key={name} className={`${shown(2, 0.7 + i * 0.85)} ${name === "LinkedIn" ? "li" : ""}`}>
                <b>{name}</b>
                <small>{why}</small>
              </li>
            ))}
          </ul>
        </section>

        {/* 4 · research, live */}
        <section className={live(3)}>
          <p className="kick"><b>03</b> It searches the web and reads LinkedIn in a real browser. You watch.</p>
          <div className="split">
            <div className="feed">
              {SEARCHES.slice(0, searchesShown).slice(-7).map((s) => (
                <p key={s}><i>search</i>{s}</p>
              ))}
            </div>
            <div className="browser">
              <div className="bar"><u>linkedin.com/search · {liSearch}</u><em>rec</em></div>
              <div className="page">
                {POSTS.slice(0, postsShown).map(([who, text]) => (
                  <div key={who} className="post">
                    <i /><div><b>{who}</b><p>{text}</p></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <p className="count">
            <span><b>{Math.round(STATS.searches * k)}</b> searches</span>
            <span><b>{Math.round(STATS.screens * k)}</b> screens recorded</span>
            <span><b>{Math.round(STATS.sources * k)}</b> sources read</span>
          </p>
        </section>

        {/* 5 · competitors */}
        <section className={live(4)}>
          <p className="kick"><b>04</b> Who is already there</p>
          <div className="mapwrap">
            <svg viewBox={`0 0 ${W} ${H}`} className="cmap">
              <rect x={px(50)} y={py(100)} width={px(100) - px(50)} height={py(50) - py(100)} fill="var(--red)" opacity=".07" />
              <rect x={px(50)} y={py(50)} width={px(100) - px(50)} height={py(0) - py(50)} fill="var(--green)" opacity=".07" />
              <line x1={px(0)} y1={py(0)} x2={px(100)} y2={py(0)} stroke="var(--faint)" strokeWidth=".15" />
              <line x1={px(0)} y1={py(0)} x2={px(0)} y2={py(100)} stroke="var(--faint)" strokeWidth=".15" />
              <line x1={px(50)} y1={py(0)} x2={px(50)} y2={py(100)} stroke="var(--line)" strokeWidth=".15" />
              <line x1={px(0)} y1={py(50)} x2={px(100)} y2={py(50)} stroke="var(--line)" strokeWidth=".15" />
              <text x={px(51)} y={py(100) + 2.6} className="ax">head-on and strong</text>
              <text x={px(51)} y={py(50) + 2.6} className="ax g">direct but weak: beatable</text>
              <text x={px(50)} y={H - 1.4} textAnchor="middle" className="ax">solves this exact problem →</text>
              <text transform={`translate(2.6 ${H / 2}) rotate(-90)`} textAnchor="middle" className="ax">entrenched →</text>
              {COMPETITORS.map(([name, kind, o, tr], i) => {
                const on = since(4) >= 0.8 + i * 0.55;
                const left = o > 72;
                // the five startups sit close together at the bottom: their labels alternate sides
                const flip = kind === "startup" && i % 2 === 1;
                const side = left !== flip ? -1 : 1;
                return (
                  <g key={name} className={on ? "pt in" : "pt"}>
                    <circle cx={px(o)} cy={py(tr)} r={on ? 1 : 0} fill={kind === "startup" ? "var(--green)" : "var(--ink)"} />
                    <text x={px(o) + side * 1.8} y={py(tr) + 0.8} textAnchor={side < 0 ? "end" : "start"}>{name}</text>
                  </g>
                );
              })}
            </svg>
            <p className={`note ${shown(4, 6)}`}>Four incumbents own the top. Five startups crowd the bottom with almost no traction.</p>
          </div>
        </section>

        {/* 6 · pains */}
        <section className={live(5)}>
          <p className="kick"><b>05</b> Where it hurts, ranked</p>
          <ul className="bars">
            {PAINS.map(([pain, n, ch], i) => {
              const on = since(5) >= 0.5 + i * 0.55;
              return (
                <li key={pain} className={on ? "in" : ""}>
                  <p>{pain}<span>{n}/10</span></p>
                  <div><i className={ch} style={{ width: on ? `${n * 10}%` : 0 }} /></div>
                </li>
              );
            })}
          </ul>
          <p className="key"><span><i className="web" />from the web</span><span><i className="linkedin" />from LinkedIn</span></p>
        </section>

        {/* 7 · verdict */}
        <section className={live(6)}>
          <p className="kick"><b>06</b> The verdict, with its receipts</p>
          <div className="verdict">
            <div className="ring">
              <svg viewBox="0 0 100 100">
                <circle cx="50" cy="50" r={r} fill="none" stroke="var(--line)" strokeWidth="3" />
                <circle cx="50" cy="50" r={r} fill="none" stroke="var(--green)" strokeWidth="3" strokeDasharray={`${(score / 100) * c} ${c}`} />
              </svg>
              <div><b>{score}</b><small>demand / 100</small></div>
            </div>
            <div>
              <span className={`tag ${shown(6, 1.2)}`}>{VERDICT}</span>
              <p className={`mid ${shown(6, 1.6)}`}>{HEADLINE}</p>
              <p className={`lede ${shown(6, 2.9)}`}>{WEDGE}</p>
            </div>
          </div>
        </section>

        {/* 8 · end */}
        <section className={live(7)}>
          <p className="kick"><i /> wish i knew</p>
          <p className={`big ${shown(7, 0.2)}`}>Know <em>before</em> you build<span className="dot" /></p>
          <p className={`lede ${shown(7, 1)}`}>That answer took {STATS.seconds} seconds. The build it replaced would have taken months.</p>
        </section>

        {!playing && t < LENGTH && <div className="dm-paused">paused</div>}
      </div>

      <div className="dm-ctl">
        <button onClick={toggle}>{t >= LENGTH ? "Replay" : playing ? "Pause" : "Play"}</button>
        <div
          className="dm-line"
          onClick={(e) => {
            const b = e.currentTarget.getBoundingClientRect();
            seek(Math.max(0, Math.min(LENGTH - 0.01, ((e.clientX - b.left) / b.width) * LENGTH)));
          }}
        >
          <i style={{ width: `${(t / LENGTH) * 100}%` }} />
          {SCENES.slice(1).map((s) => <u key={s.at} style={{ left: `${(s.at / LENGTH) * 100}%` }} />)}
        </div>
        <span>{String(Math.floor(t)).padStart(2, "0")} / {LENGTH}s</span>
        <Link href="/app" className="go">Ask the market</Link>
      </div>
    </div>
  );
}
