import Link from "next/link";

export default function Landing() {
  return (
    <>
      <header className="hdr">
        <Link href="/" className="brand"><i className="sq" /> wish i knew</Link>
        <nav>
          <Link href="/demo" className="pill">60-second demo</Link>
          <Link href="/app" className="pill on">Open the app</Link>
        </nav>
      </header>

      <main>
        <section className="hero wrap">
          <div>
            <p className="kicker"><b>Market research, before the first commit</b></p>
            <h1>
              I wish I knew what the market wants <em>before building</em><span className="dot" />
            </h1>
            <p className="sub">
              Describe the feature. Claude Opus 5.5 decides which sources are worth reading for your idea, searches
              them, opens LinkedIn in a real browser to read what practitioners post, and shows you who already does
              it, where it hurts and what customers are asking for.
            </p>
            <div className="links">
              <Link href="/app" className="pill go">Ask the market</Link>
              <Link href="/demo" className="pill">Watch it in 60 seconds</Link>
            </div>
          </div>
        </section>

        <section className="sec wrap">
          <p className="kicker"><b>How a question is answered</b></p>
          <h2>Four steps, and you watch every one.</h2>
          <div className="grid">
            <div className="on">
              <p className="n">01</p>
              <h3>Claude picks the sources</h3>
              <p>TechCrunch, Hacker News, Reddit, G2, Product Hunt, niche forums. It chooses by fit for your idea and says why each one is in.</p>
            </div>
            <div>
              <p className="n">02</p>
              <h3>The web is searched</h3>
              <p>Each query and every result appears as it happens. Pages that matter are opened and read in full.</p>
            </div>
            <div>
              <p className="n">03</p>
              <h3>LinkedIn is read in Chrome</h3>
              <p>A Claude Code session opens LinkedIn in a signed-in browser and reads the posts. Every screen is recorded and replayable.</p>
            </div>
            <div>
              <p className="n">04</p>
              <h3>The evidence is drawn</h3>
              <p>A demand score, a map of competitors, pains ranked by how much they hurt, what buyers want, and the gaps nobody serves.</p>
            </div>
          </div>
        </section>

        <section className="sec wrap">
          <p className="kicker"><b>What you get</b></p>
          <h2>A verdict with its receipts.</h2>
          <div className="grid">
            <div>
              <h3>Competitors</h3>
              <p>Who is already there, plotted by how directly they solve your problem and how entrenched they are.</p>
            </div>
            <div>
              <h3>Pains</h3>
              <p>What people complain about in their own words, each with the link it came from.</p>
            </div>
            <div>
              <h3>Wants</h3>
              <p>What buyers ask for that nobody ships, and how strongly.</p>
            </div>
            <div className="on">
              <h3>Gaps</h3>
              <p>The openings left, why they are still open, and the first thing to test this week.</p>
            </div>
          </div>
          <div className="links">
            <Link href="/app" className="pill go">Ask the market</Link>
          </div>
        </section>
      </main>

      <footer className="foot">
        <span>wish i knew · built at a hackathon with Claude Opus 5.5</span>
        <span>Research runs on the builder&apos;s laptop; results are stored in Supabase.</span>
      </footer>
    </>
  );
}
