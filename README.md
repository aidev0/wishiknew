# wish i knew

*I wish I knew what the market wants before building.*

Describe a feature. Claude Opus 5.5 decides which sources are worth reading for that idea, searches the web,
reads LinkedIn in a real browser, and draws what it found: a demand score, a competitor map, pains ranked by
intensity, what customers want, and the gaps nobody serves.

- `/` landing page
- `/app` ask a question, watch the research live, read the report, ask follow-ups
- `/demo` a 60-second animated walkthrough, replaying a real run

## How it works

```
browser ──> Next.js (local or Heroku) ──> Supabase Postgres <── worker (your laptop)
                                                                  ├─ Claude Opus 5.5: plan, web search, synthesis, chat
                                                                  └─ Claude Code --chrome: LinkedIn in your Chrome
```

The web app only reads and writes the database. A question is a row in `runs` with status `queued`. The worker
on the laptop claims it and runs four steps, writing an `events` row for everything it does, which the page
polls once a second:

1. **Plan** Claude Opus 5.5 picks 5 to 8 sources for this idea and says why, plus three LinkedIn searches.
2. **Web** Claude Opus 5.5 with the web search and web fetch tools; every query and result is an event.
3. **LinkedIn** a `claude -p --chrome` session opens LinkedIn in the signed-in Chrome, reads the posts, and
   screenshots each screen. The screenshots are stored in `frames`, in order: that is the recording of the
   search, replayable in the app. Runs in parallel with step 2.
4. **Synthesis** Claude Opus 5.5 turns the evidence into the structured report the charts are drawn from.

Follow-up questions are rows in `messages`; the worker streams the answer into the row.

## Run it

```
cp .env.example .env      # DATABASE_URL and ANTHROPIC_API_KEY
psql "$DATABASE_URL" -f db/schema.sql
npm install
npm run dev               # the app, http://localhost:3210
npm run worker            # the researcher; needs Claude Code and Chrome with the Claude extension
```

Heroku runs only the web app and needs only `DATABASE_URL`. Questions asked there wait in the queue until the
worker on the laptop is running; the header shows whether it is online.
