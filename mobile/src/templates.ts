import type { WidgetSpec } from "./types";

export interface Template {
  id: string;
  emoji: string;
  name: string;
  spec: WidgetSpec;
}

const nextNewYear = new Date(new Date().getFullYear() + 1, 0, 1).toISOString();

/** Free, instant widgets: no AI call, no credits. */
export const TEMPLATES: Template[] = [
  {
    id: "water",
    emoji: "💧",
    name: "Water tracker",
    spec: {
      title: "Hydration",
      color: "secondary",
      size: "medium",
      blocks: [
        { type: "emoji", emoji: "💧" },
        { type: "counter", label: "Glasses today", start: 0, step: 1 },
        { type: "text", text: "Goal: 8 glasses", style: "label" },
      ],
    },
  },
  {
    id: "clock",
    emoji: "🕒",
    name: "Clock & date",
    spec: {
      title: "Now",
      color: "primary",
      size: "small",
      blocks: [{ type: "clock", format: "12h", showSeconds: false }, { type: "date" }],
    },
  },
  {
    id: "quote",
    emoji: "✨",
    name: "Daily quote",
    spec: {
      title: "Today",
      color: "tertiary",
      size: "medium",
      blocks: [{ type: "quote", text: "Small steps every day add up to big change.", author: "OpenWidget AI" }],
    },
  },
  {
    id: "newyear",
    emoji: "🎆",
    name: "New Year countdown",
    spec: {
      title: "New Year",
      color: "primary",
      size: "small",
      blocks: [{ type: "countdown", label: "Until January 1st", target: nextNewYear }],
    },
  },
  {
    id: "todo",
    emoji: "✅",
    name: "To-do list",
    spec: {
      title: "Today",
      color: "neutral",
      size: "medium",
      blocks: [
        {
          type: "checklist",
          items: [
            { text: "Plan the day", done: false },
            { text: "Move for 20 minutes", done: false },
            { text: "Read a chapter", done: false },
          ],
        },
      ],
    },
  },
  {
    id: "streak",
    emoji: "🔥",
    name: "Habit streak",
    spec: {
      title: "Meditation",
      color: "error",
      size: "medium",
      blocks: [
        { type: "stat", label: "Current streak", value: "0", unit: "days" },
        { type: "progress", label: "Goal: 30 days", value: 0 },
      ],
    },
  },
];

export const PROMPT_IDEAS = [
  "Water tracker with a big + button",
  "Countdown to my birthday on June 3",
  "Reading goal: 12 books this year, 4 done",
  "Morning routine checklist",
];
