// JSON schemas for the structured answers. Every object is closed and every field required.
const str = { type: "string" } as const;
const int = { type: "integer" } as const;
const obj = (properties: Record<string, unknown>) => ({
  type: "object", properties, required: Object.keys(properties), additionalProperties: false,
});
const arr = (items: unknown) => ({ type: "array", items });
const channel = { type: "string", enum: ["web", "linkedin"] };

export const PLAN_SCHEMA = obj({
  restated: str,
  audience: str,
  sources: arr(obj({ name: str, domain: str, why: str, queries: arr(str) })),
  linkedin_queries: arr(str),
  browse_urls: arr(obj({ url: str, why: str })),
  competitor_guesses: arr(str),
});

export const LINKEDIN_SCHEMA = obj({
  signed_in: { type: "boolean" },
  posts: arr(obj({ author: str, role: str, text: str, reactions: int, comments: int, url: str, query: str })),
  pages: arr(obj({ url: str, title: str, takeaways: arr(str) })),
  summary: str,
});

export const REPORT_SCHEMA = obj({
  headline: str,
  verdict: { type: "string", enum: ["build", "build_narrower", "dont_build"] },
  demand_score: int,
  summary: str,
  competitors: arr(obj({
    name: str, url: str, kind: { type: "string", enum: ["incumbent", "startup", "open_source", "adjacent"] },
    what: str, strength: str, weakness: str, overlap: int, traction: int,
  })),
  pains: arr(obj({ pain: str, intensity: int, mentions: int, who: str, quote: str, source: str, url: str, channel })),
  wants: arr(obj({ want: str, strength: int, evidence: str, url: str })),
  insights: arr(obj({ insight: str, channel: { type: "string", enum: ["web", "linkedin", "both"] }, why_it_matters: str })),
  gaps: arr(obj({ gap: str, why_open: str, first_step: str })),
  sources: arr(obj({ name: str, url: str, channel, signal: int, takeaway: str })),
});
