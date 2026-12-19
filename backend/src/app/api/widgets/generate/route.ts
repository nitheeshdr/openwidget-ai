import { NextResponse } from "next/server";
import { z } from "zod";
import { authDevice } from "@/lib/auth";
import { publicCredits } from "@/lib/credits";
import { collections } from "@/lib/db";
import { HttpError, handle, parseBody, rateLimit } from "@/lib/http";
import { byokKey, complete, metered, type Usage } from "@/lib/llm";
import { WIDGET_SYSTEM_PROMPT, extractJson, widgetSpecSchema, type WidgetSpec } from "@/lib/widgetSpec";

const schema = z.object({
  prompt: z.string().min(3).max(500),
  existing: widgetSpecSchema.optional(), // present when editing a widget
});

export const POST = handle(async (req) => {
  const d = await authDevice(req);
  await rateLimit(`widget:${d._id}`, 10);
  const { prompt, existing } = await parseBody(req, schema);

  const { result, charged } = await metered(d, "widget", byokKey(req), async (ai) => {
    const today = new Date().toISOString();
    const first =
      (existing ? `Existing widget:\n${JSON.stringify(existing)}\n\nEdit request: ` : "Request: ") +
      `${prompt}\n\nCurrent date-time: ${today}`;
    const convo: { role: "user" | "assistant"; content: string }[] = [{ role: "user", content: first }];
    const total: Usage = { in: 0, out: 0 };

    for (let attempt = 0; attempt < 2; attempt++) {
      const r = await complete({ ai, system: WIDGET_SYSTEM_PROMPT, messages: convo, maxTokens: 1200 });
      total.in += r.usage.in;
      total.out += r.usage.out;
      try {
        const spec: WidgetSpec = widgetSpecSchema.parse(extractJson(r.text));
        return { result: spec, usage: total };
      } catch (e) {
        convo.push(
          { role: "assistant", content: r.text },
          { role: "user", content: `That was invalid (${e instanceof Error ? e.message.slice(0, 300) : "bad JSON"}). Reply again with only the corrected JSON object.` },
        );
      }
    }
    throw new HttpError(422, "I couldn't build that widget. Try rephrasing it.", "bad_widget");
  });

  const { events, devices } = await collections();
  await events.insertOne({
    deviceId: d._id,
    type: existing ? "widget_edited" : "widget_generated",
    ts: new Date(),
  });
  const fresh = (await devices.findOne({ _id: d._id })) ?? d;
  return NextResponse.json({ widget: result, charged, credits: publicCredits(fresh) });
});
