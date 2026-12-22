import Anthropic from "@anthropic-ai/sdk";

export const client = new Anthropic();
export const MODEL = "claude-opus-5-5";
// if a safety classifier declines a request, the API re-runs it on a fallback model in the same call
const BETAS: Anthropic.Beta.AnthropicBeta[] = ["server-side-fallback-2026-07-01"];
export type Effort = "low" | "medium" | "high";

function textOf(msg: Anthropic.Beta.BetaMessage): string {
  return msg.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
}

function check(msg: Anthropic.Beta.BetaMessage) {
  if (msg.stop_reason === "refusal") throw new Error("Claude declined this request");
  if (msg.stop_reason === "max_tokens") throw new Error("the answer ran past the output limit");
}

/** One question, one answer that matches the schema. */
export async function structured<T>(system: string, user: string, schema: Record<string, unknown>, effort: Effort): Promise<T> {
  const msg = await client.beta.messages
    .stream({
      model: MODEL,
      max_tokens: 32000,
      betas: BETAS,
      fallbacks: "default",
      system,
      messages: [{ role: "user", content: user }],
      output_config: { effort, format: { type: "json_schema", schema } },
    })
    .finalMessage();
  check(msg);
  return JSON.parse(textOf(msg)) as T;
}

/** Research with web search and web fetch. Every finished content block is handed to onBlock as it arrives. */
export async function research(
  system: string,
  user: string,
  onBlock: (block: Anthropic.Beta.BetaContentBlock) => void,
): Promise<string> {
  const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: "user", content: user }];
  let out = "";
  for (let turn = 0; turn < 8; turn++) {
    const stream = client.beta.messages.stream({
      model: MODEL,
      max_tokens: 32000,
      betas: BETAS,
      fallbacks: "default",
      system,
      messages,
      tools: [
        { type: "web_search_20260318", name: "web_search", max_uses: 14 },
        { type: "web_fetch_20260318", name: "web_fetch", max_uses: 6 },
      ],
      output_config: { effort: "medium" },
    });
    stream.on("contentBlock", onBlock);
    const msg = await stream.finalMessage();
    check(msg);
    out += textOf(msg);
    // a long server-tool turn pauses: hand the turn back and it carries on
    if (msg.stop_reason === "pause_turn") {
      messages.push({ role: "assistant", content: msg.content as Anthropic.Beta.BetaContentBlockParam[] });
      continue;
    }
    break;
  }
  return out;
}

/** A streamed plain answer for the follow-up chat. */
export async function chat(
  system: string,
  messages: Anthropic.Beta.BetaMessageParam[],
  onText: (soFar: string) => void,
): Promise<string> {
  let soFar = "";
  const stream = client.beta.messages.stream({
    model: MODEL,
    max_tokens: 16000,
    betas: BETAS,
    fallbacks: "default",
    system,
    messages,
    output_config: { effort: "low" },
  });
  stream.on("text", (delta) => {
    soFar += delta;
    onText(soFar);
  });
  const msg = await stream.finalMessage();
  check(msg);
  return textOf(msg);
}
