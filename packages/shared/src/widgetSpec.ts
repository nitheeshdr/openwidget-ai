import { z } from "zod";

/**
 * Widgets are declarative JSON, never code. The model fills this schema and the
 * app renders it with native components, so a prompt can't run arbitrary code.
 */
const color = z.enum(["primary", "secondary", "tertiary", "error", "neutral"]);

const block = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("text"),
    text: z.string().max(300),
    style: z.enum(["display", "headline", "title", "body", "label"]).default("body"),
  }),
  z.object({
    type: z.literal("stat"),
    label: z.string().max(40),
    value: z.string().max(40),
    unit: z.string().max(16).optional(),
    hint: z.string().max(60).optional(),
  }),
  z.object({
    type: z.literal("clock"),
    format: z.enum(["12h", "24h"]).default("12h"),
    showSeconds: z.boolean().default(false),
  }),
  z.object({ type: z.literal("date") }),
  z.object({
    type: z.literal("countdown"),
    label: z.string().max(40),
    target: z.string().max(40), // ISO date-time
  }),
  z.object({
    type: z.literal("checklist"),
    items: z.array(z.object({ text: z.string().max(80), done: z.boolean().default(false) })).min(1).max(10),
  }),
  z.object({
    type: z.literal("progress"),
    label: z.string().max(40),
    value: z.number().min(0).max(100),
  }),
  z.object({
    type: z.literal("quote"),
    text: z.string().max(240),
    author: z.string().max(40).optional(),
  }),
  z.object({
    type: z.literal("counter"),
    label: z.string().max(40),
    start: z.number().default(0),
    step: z.number().default(1),
  }),
  z.object({ type: z.literal("emoji"), emoji: z.string().min(1).max(8) }),
  z.object({
    type: z.literal("todo"),
    placeholder: z.string().max(40).optional(),
    items: z.array(z.string().max(80)).max(10).default([]),
  }),
]);

export const widgetSpecSchema = z.object({
  title: z.string().min(1).max(40),
  color: color.default("primary"),
  size: z.enum(["small", "medium", "large"]).default("medium"),
  blocks: z.array(block).min(1).max(6),
});

export type WidgetSpec = z.infer<typeof widgetSpecSchema>;

export const WIDGET_SYSTEM_PROMPT = `You design home-screen widgets for a mobile app. Reply with ONE JSON object and nothing else (no markdown, no prose).

Schema:
{
  "title": string (<=40 chars),
  "color": "primary" | "secondary" | "tertiary" | "error" | "neutral",
  "size": "small" | "medium" | "large",
  "blocks": 1-6 items, each one of:
    {"type":"text","text":string,"style":"display"|"headline"|"title"|"body"|"label"}
    {"type":"stat","label":string,"value":string,"unit"?:string,"hint"?:string}
    {"type":"clock","format":"12h"|"24h","showSeconds":boolean}
    {"type":"date"}
    {"type":"countdown","label":string,"target":"ISO 8601 date-time"}
    {"type":"checklist","items":[{"text":string,"done":boolean}]}   (1-10 items)
    {"type":"progress","label":string,"value":0-100}
    {"type":"quote","text":string,"author"?:string}
    {"type":"counter","label":string,"start":number,"step":number}   (tappable +/- counter, e.g. water glasses)
    {"type":"emoji","emoji":string}
    {"type":"todo","placeholder"?:string,"items":[string]}   (editable to-do list: the user adds and removes tasks themselves; items are optional starters)
}

Rules:
- Pick the simplest layout that fits the request; small = 1-2 blocks, medium = 2-4, large = 3-6.
- You cannot fetch live data (weather, stocks). If asked, build the closest offline widget (e.g. a manual stat) rather than inventing numbers presented as live.
- For countdowns, use an absolute future date. Today's date is provided in the user message.
- If given an existing widget and an edit request, return the full updated widget.
- Keep text short and friendly. Output valid JSON only.`;

export function extractJson(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("No JSON object in reply");
  return JSON.parse(text.slice(start, end + 1));
}

/** What the app may hold: defaults optional, as the model/templates may omit them. */
export type WidgetSpecInput = z.input<typeof widgetSpecSchema>;
