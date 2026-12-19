import Anthropic from "@anthropic-ai/sdk";
import { collections, type DeviceDoc } from "./db";
import { COSTS, type AiKind } from "./plans";
import { refundCredits, spendCredits } from "./credits";
import { HttpError } from "./http";
import { getPricing } from "./pricing";

export type Provider = "nvidia" | "openai" | "anthropic" | "groq";
export interface Ai {
  provider: Provider;
  apiKey: string;
}
export interface Usage {
  in: number;
  out: number;
}

const NAMES: Record<Provider, string> = { nvidia: "NVIDIA", openai: "OpenAI", anthropic: "Anthropic", groq: "Groq" };

// OpenAI-compatible endpoints (NVIDIA NIM, OpenAI, Groq).
const BASES: Record<Exclude<Provider, "anthropic">, string> = {
  nvidia: "https://integrate.api.nvidia.com/v1",
  openai: "https://api.openai.com/v1",
  groq: "https://api.groq.com/openai/v1",
};

const MODELS: Record<Provider, () => string> = {
  nvidia: () => process.env.NVIDIA_MODEL ?? "meta/llama-3.3-70b-instruct",
  openai: () => process.env.OPENAI_MODEL ?? "gpt-4o-mini",
  anthropic: () => process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5",
  groq: () => process.env.GROQ_MODEL ?? "llama-3.3-70b-versatile",
};

export class UpstreamError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function complete(opts: {
  ai: Ai;
  system: string;
  messages: { role: "user" | "assistant"; content: string }[];
  maxTokens: number;
}): Promise<{ text: string; usage: Usage }> {
  const { ai } = opts;
  if (ai.provider === "anthropic") {
    const client = new Anthropic({ apiKey: ai.apiKey });
    const res = await client.messages.create({
      model: MODELS.anthropic(),
      max_tokens: opts.maxTokens,
      system: opts.system,
      messages: opts.messages,
    });
    const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    return { text, usage: { in: res.usage.input_tokens, out: res.usage.output_tokens } };
  }

  const res = await fetch(`${BASES[ai.provider]}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${ai.apiKey}` },
    body: JSON.stringify({
      model: MODELS[ai.provider](),
      max_tokens: opts.maxTokens,
      temperature: 0.6,
      messages: [{ role: "system", content: opts.system }, ...opts.messages],
    }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw new UpstreamError(res.status, (await res.text().catch(() => "")).slice(0, 200));
  const j = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  return {
    text: j.choices?.[0]?.message?.content ?? "",
    usage: { in: j.usage?.prompt_tokens ?? 0, out: j.usage?.completion_tokens ?? 0 },
  };
}

/** Which provider a pasted key belongs to, from its well-known prefix. */
export function detectProvider(key: string): Provider {
  if (key.startsWith("sk-ant-")) return "anthropic";
  if (key.startsWith("gsk_")) return "groq";
  if (key.startsWith("nvapi-")) return "nvidia";
  return "openai"; // sk-..., sk-proj-...
}

/** Reads and sanity-checks the bring-your-own-key header (OpenAI, Anthropic or Groq). Never stored or logged. */
export function byokKey(req: Request): Ai | null {
  const k = req.headers.get("x-user-api-key")?.trim();
  if (!k) return null;
  if (k.length < 20 || k.length > 300 || /\s/.test(k)) throw new HttpError(400, "That API key looks invalid", "bad_key");
  return { provider: detectProvider(k), apiKey: k };
}

/** Server key for Free, Pro and Top-up users: NVIDIA. */
export function serverAi(): Ai | null {
  const k = process.env.NVIDIA_API_KEY;
  return k ? { provider: "nvidia", apiKey: k } : null;
}

/**
 * Charges credits (unless BYOK), runs the AI call, refunds on failure, logs usage.
 */
export async function metered<T>(
  device: DeviceDoc,
  kind: AiKind,
  user: Ai | null,
  run: (ai: Ai) => Promise<{ result: T; usage: Usage }>,
): Promise<{ result: T; charged: number }> {
  if (user && !(await getPricing()).features.byok) throw new HttpError(403, "Bringing your own key is turned off right now", "feature_off");
  const ai = user ?? serverAi();
  if (!ai) {
    throw new HttpError(503, "AI isn't configured on the server yet. Add your own API key in Settings.", "no_ai");
  }
  const cost = user ? 0 : COSTS[kind];
  if (cost) await spendCredits(device, cost);

  try {
    const { result, usage } = await run(ai);
    const { usage: usageCol } = await collections();
    await usageCol.insertOne({
      deviceId: device._id,
      kind,
      byok: !!user,
      provider: ai.provider,
      credits: cost,
      tokensIn: usage.in,
      tokensOut: usage.out,
      ts: new Date(),
    });
    return { result, charged: cost };
  } catch (e) {
    if (cost) await refundCredits(device._id, cost);
    if (e instanceof HttpError) throw e;
    const status = e instanceof UpstreamError ? e.status : e instanceof Anthropic.APIError ? (e.status ?? 0) : 0;
    const who = NAMES[ai.provider];
    if (status === 401 || status === 403) {
      throw new HttpError(401, user ? `Your ${who} API key was rejected` : "Server AI key is invalid", "bad_key");
    }
    if (status === 429) throw new HttpError(429, `${who} is rate limiting. Try again shortly.`, "upstream_limit");
    console.error("AI error", ai.provider, e instanceof Error ? e.message : e);
    throw new HttpError(502, "The AI request failed. Your credits were not charged.", "upstream");
  }
}
