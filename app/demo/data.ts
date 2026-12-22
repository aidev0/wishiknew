// The demo replays a real run of the app (21 December 2026): the question, the sources Claude Opus 5.5 chose,
// the searches it made, and the report it wrote. Nothing here is invented for the animation.
export const QUERY =
  "An AI agent that watches competitor pricing pages and changelogs and alerts B2B SaaS product teams when something changes";

export const SOURCES: [string, string][] = [
  ["G2", "what buyers love and hate about today's tools"],
  ["Reddit", "how PMs track competitors now, and what frustrates them"],
  ["Hacker News", "prior attempts and skeptical technical feedback"],
  ["Product Hunt", "the small tools already launched, and their reception"],
  ["Product Marketing Alliance", "the people who own competitive intel"],
  ["Indie Hackers", "founders of similar tools sharing revenue and churn"],
  ["X", "how people react when a competitor changes price"],
  ["LinkedIn", "read in Chrome: three searches, in practitioners' words"],
];

export const SEARCHES = [
  "site:g2.com Crayon competitive intelligence reviews",
  "site:reddit.com how do you track competitors pricing changes",
  "site:g2.com Klue reviews",
  "site:news.ycombinator.com Show HN competitor monitoring",
  "Visualping pricing AI competitor monitoring",
  "site:indiehackers.com competitor monitoring SaaS revenue",
  "Crayon competitive intelligence funding 2025",
  "site:producthunt.com competitor monitoring AI",
  "AI competitor monitoring startup raises 2026",
];

export const LINKEDIN_SEARCHES = ["tracking competitor pricing changes", "competitor intel takes forever", "missed competitor launch"];

// what was read on LinkedIn, as the report paraphrased it
export const POSTS: [string, string][] = [
  ["Brand and marketing leader", "Tried the big CI platforms. None would say which movements actually matter."],
  ["GTM lead", "Nobody tracks how competitors price week to week, so “lost on price” goes unchecked."],
  ["PM at a Series B SaaS", "The PMM left. Competitive coverage landed on PMs, and launches slip by."],
];

// name, kind, overlap, traction
export const COMPETITORS: [string, "incumbent" | "startup", number, number][] = [
  ["Visualping", "incumbent", 90, 70],
  ["Klue", "incumbent", 50, 85],
  ["Crayon", "incumbent", 55, 75],
  ["Kompyte", "incumbent", 55, 65],
  ["Changeflow", "startup", 70, 30],
  ["Spydomo", "startup", 65, 20],
  ["Parano.ai", "startup", 85, 10],
  ["Clairop", "startup", 80, 8],
  ["JABB Watch", "startup", 75, 5],
];

export const PAINS: [string, number, "web" | "linkedin"][] = [
  ["Tools surface plenty of activity but don't say which changes matter", 8, "linkedin"],
  ["Teams learn about competitor changes too late to respond", 7, "web"],
  ["Nobody tracks competitor pricing week to week", 7, "linkedin"],
  ["Options are too slow (manual) or too noisy (alerts)", 6, "web"],
  ["Enterprise CI platforms are too expensive for product teams", 5, "web"],
];

export const SCORE = 34;
export const VERDICT = "Build it narrower";
export const HEADLINE = "Don't build another change-alert tool. Detection is commoditized from $14 a month.";
export const WEDGE = "The opening: tell product teams which competitor changes matter, and what to do.";
export const STATS = { searches: 14, screens: 12, sources: 31, seconds: 174 };
