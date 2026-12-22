"use client";

import { useEffect, useState } from "react";
import type { Frame } from "@/lib/types";

// The recording of the browser session: the screenshots the agent took, in order, played like a video. While
// the session is live it follows the newest frame; afterwards it can be played back and scrubbed.
export default function Recording({ frames, live }: { frames: Frame[]; live: boolean }) {
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const n = frames.length;

  useEffect(() => {
    if (live && n) setAt(n - 1);
  }, [live, n]);

  useEffect(() => {
    if (!playing || live || n < 2) return;
    const t = setInterval(() => setAt((i) => (i + 1) % n), 1400);
    return () => clearInterval(t);
  }, [playing, live, n]);

  const frame = frames[Math.min(at, n - 1)];
  return (
    <div className="rec">
      <div className="rec-top">
        <u>{frame?.url ?? "the operator's Chrome"}</u>
        {live && <em>rec</em>}
      </div>
      <div className="rec-view">
        {frame ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/api/frames/${frame.id}`} alt={`Screen ${at + 1}: ${frame.url ?? ""}`} />
        ) : (
          <p>{live ? "Chrome is opening. The first screen appears here." : "No screens were recorded for this run."}</p>
        )}
      </div>
      {n > 0 && (
        <div className="rec-ctl">
          <button onClick={() => setPlaying((p) => !p)} disabled={live}>{live ? "live" : playing ? "pause" : "play"}</button>
          <input type="range" min={0} max={Math.max(n - 1, 0)} value={Math.min(at, n - 1)} onChange={(e) => { setPlaying(false); setAt(Number(e.target.value)); }} aria-label="Frame" />
          <span>{Math.min(at, n - 1) + 1} / {n}</span>
        </div>
      )}
    </div>
  );
}
