export type Source = { name: string; domain: string; why: string; queries: string[] };
export type Plan = {
  restated: string;
  audience: string;
  sources: Source[];
  linkedin_queries: string[];
  browse_urls: { url: string; why: string }[];
  competitor_guesses: string[];
};

export type Competitor = {
  name: string; url: string; kind: "incumbent" | "startup" | "open_source" | "adjacent";
  what: string; strength: string; weakness: string; overlap: number; traction: number;
};
export type Pain = { pain: string; intensity: number; mentions: number; who: string; quote: string; source: string; url: string; channel: Channel };
export type Want = { want: string; strength: number; evidence: string; url: string };
export type Insight = { insight: string; channel: Channel | "both"; why_it_matters: string };
export type Gap = { gap: string; why_open: string; first_step: string };
export type SourceSignal = { name: string; url: string; channel: Channel; signal: number; takeaway: string };
export type Channel = "web" | "linkedin";
export type Report = {
  headline: string;
  verdict: "build" | "build_narrower" | "dont_build";
  demand_score: number;
  summary: string;
  competitors: Competitor[];
  pains: Pain[];
  wants: Want[];
  insights: Insight[];
  gaps: Gap[];
  sources: SourceSignal[];
};

export type LinkedInPost = { author: string; role: string; text: string; reactions: number; comments: number; url: string; query: string };
export type LinkedIn = {
  signed_in: boolean;
  posts: LinkedInPost[];
  pages: { url: string; title: string; takeaways: string[] }[];
  summary: string;
};

export type RunStatus = "queued" | "running" | "done" | "failed";
export type Run = {
  id: string; query: string; status: RunStatus; plan: Plan | null; linkedin: LinkedIn | null;
  report: Report | null; error: string | null; created_at: string; started_at: string | null; finished_at: string | null;
};
export type Ev = { id: number; kind: string; data: Record<string, any>; created_at: string };
export type Frame = { id: number; url: string | null };
export type Msg = { id: number; role: "user" | "assistant"; content: string; status: string };
export type StageName = "plan" | "web" | "linkedin" | "synthesis";
