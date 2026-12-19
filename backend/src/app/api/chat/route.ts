import { NextResponse } from "next/server";
import { z } from "zod";
import { authDevice } from "@/lib/auth";
import { publicCredits } from "@/lib/credits";
import { collections } from "@/lib/db";
import { handle, parseBody, rateLimit } from "@/lib/http";
import { byokKey, complete, metered } from "@/lib/llm";

const schema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(4000) }))
    .min(1)
    .max(30),
});

const SYSTEM = `You are OpenWidget AI's friendly assistant inside a mobile app where people build their own home-screen widgets by describing them.
Be concise and warm. Use short paragraphs. If the user wants a widget (a tracker, countdown, checklist, quote, clock...), tell them they can tap "Create" and describe it, and suggest a good prompt for it. Never claim to have live data like weather or stocks.`;

export const POST = handle(async (req) => {
  const d = await authDevice(req);
  await rateLimit(`chat:${d._id}`, 20);
  const { messages } = await parseBody(req, schema);
  if (messages[messages.length - 1].role !== "user") {
    return NextResponse.json({ error: "Last message must be from the user" }, { status: 400 });
  }

  const { result, charged } = await metered(d, "chat", byokKey(req), async (ai) => {
    const r = await complete({ ai, system: SYSTEM, messages, maxTokens: 700 });
    return { result: r.text, usage: r.usage };
  });

  const { events, devices } = await collections();
  await events.insertOne({ deviceId: d._id, type: "chat_message", ts: new Date() });
  const fresh = (await devices.findOne({ _id: d._id })) ?? d;
  return NextResponse.json({ reply: result, charged, credits: publicCredits(fresh) });
});
