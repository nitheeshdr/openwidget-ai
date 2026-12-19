import type { WidgetSpec } from "./types";

export type TemplateCategory = "Productivity" | "Health" | "Time" | "Inspire" | "Tracking";
export const CATEGORIES: TemplateCategory[] = ["Productivity", "Health", "Time", "Inspire", "Tracking"];

export interface Template {
  id: string;
  emoji: string;
  name: string;
  desc: string;
  category: TemplateCategory;
  featured?: boolean;
  spec: WidgetSpec;
}

const year = new Date().getFullYear();
const iso = (y: number, m: number, d: number) => new Date(y, m, d).toISOString();
const nextNewYear = iso(year + 1, 0, 1);
const nextBirthdayish = iso(new Date().getMonth() > 5 ? year + 1 : year, 5, 1);

/** Free, instant widgets: no AI call, no credits. */
export const TEMPLATES: Template[] = [
  {
    id: "water", emoji: "💧", name: "Water tracker", desc: "Tap + for every glass", category: "Health", featured: true,
    spec: { title: "Hydration", color: "secondary", size: "medium", blocks: [{ type: "emoji", emoji: "💧" }, { type: "counter", label: "Glasses today", start: 0, step: 1 }, { type: "text", text: "Goal: 8 glasses", style: "label" }] },
  },
  {
    id: "clock", emoji: "🕒", name: "Clock & date", desc: "Time and today's date", category: "Time", featured: true,
    spec: { title: "Now", color: "primary", size: "small", blocks: [{ type: "clock", format: "12h", showSeconds: false }, { type: "date" }] },
  },
  {
    id: "clock24", emoji: "⏱️", name: "24-hour clock", desc: "With seconds", category: "Time",
    spec: { title: "Precise time", color: "neutral", size: "small", blocks: [{ type: "clock", format: "24h", showSeconds: true }, { type: "date" }] },
  },
  {
    id: "quote", emoji: "✨", name: "Daily quote", desc: "A small nudge", category: "Inspire", featured: true,
    spec: { title: "Today", color: "tertiary", size: "medium", blocks: [{ type: "quote", text: "Small steps every day add up to big change.", author: "OpenWidget AI" }] },
  },
  {
    id: "focus", emoji: "🎯", name: "Focus mantra", desc: "One line to keep you on track", category: "Inspire",
    spec: { title: "Focus", color: "primary", size: "small", blocks: [{ type: "text", text: "One thing at a time.", style: "headline" }] },
  },
  {
    id: "newyear", emoji: "🎆", name: "New Year countdown", desc: "Days until January 1st", category: "Time", featured: true,
    spec: { title: "New Year", color: "primary", size: "small", blocks: [{ type: "countdown", label: "Until January 1st", target: nextNewYear }] },
  },
  {
    id: "summer", emoji: "🏖️", name: "Summer countdown", desc: "Until June 1st", category: "Time",
    spec: { title: "Summer", color: "tertiary", size: "small", blocks: [{ type: "countdown", label: "Until summer", target: nextBirthdayish }] },
  },
  {
    id: "tasks", emoji: "📝", name: "Task list", desc: "Add and remove your own tasks", category: "Productivity", featured: true,
    spec: { title: "Tasks", color: "neutral", size: "large", blocks: [{ type: "todo", placeholder: "Add a task", items: ["Plan the day"] }] },
  },
  {
    id: "todo", emoji: "✅", name: "To-do list", desc: "Three quick tasks to start", category: "Productivity", featured: true,
    spec: { title: "Today", color: "neutral", size: "medium", blocks: [{ type: "checklist", items: [{ text: "Plan the day", done: false }, { text: "Move for 20 minutes", done: false }, { text: "Read a chapter", done: false }] }] },
  },
  {
    id: "morning", emoji: "🌅", name: "Morning routine", desc: "Start the day the same way", category: "Productivity",
    spec: { title: "Morning", color: "secondary", size: "medium", blocks: [{ type: "checklist", items: [{ text: "Water", done: false }, { text: "Stretch", done: false }, { text: "Journal", done: false }, { text: "Top 3 tasks", done: false }] }] },
  },
  {
    id: "groceries", emoji: "🛒", name: "Shopping list", desc: "Tick items as you shop", category: "Productivity",
    spec: { title: "Groceries", color: "primary", size: "medium", blocks: [{ type: "checklist", items: [{ text: "Milk", done: false }, { text: "Eggs", done: false }, { text: "Fruit", done: false }, { text: "Bread", done: false }] }] },
  },
  {
    id: "deepwork", emoji: "🧠", name: "Deep work", desc: "Count focused sessions", category: "Productivity",
    spec: { title: "Deep work", color: "neutral", size: "medium", blocks: [{ type: "counter", label: "Sessions today", start: 0, step: 1 }, { type: "progress", label: "Goal: 4 sessions", value: 0 }] },
  },
  {
    id: "streak", emoji: "🔥", name: "Habit streak", desc: "Build a 30-day streak", category: "Tracking", featured: true,
    spec: { title: "Meditation", color: "error", size: "medium", blocks: [{ type: "stat", label: "Current streak", value: "0", unit: "days" }, { type: "progress", label: "Goal: 30 days", value: 0 }] },
  },
  {
    id: "reading", emoji: "📚", name: "Reading goal", desc: "Books read this year", category: "Tracking",
    spec: { title: "Reading", color: "tertiary", size: "medium", blocks: [{ type: "stat", label: "Books this year", value: "0", unit: "of 12" }, { type: "progress", label: "Yearly goal", value: 0 }] },
  },
  {
    id: "steps", emoji: "👟", name: "Steps goal", desc: "Daily movement target", category: "Health",
    spec: { title: "Steps", color: "secondary", size: "medium", blocks: [{ type: "stat", label: "Today", value: "0", unit: "steps" }, { type: "progress", label: "Goal: 10,000", value: 0 }] },
  },
  {
    id: "sleep", emoji: "😴", name: "Sleep log", desc: "Hours slept last night", category: "Health",
    spec: { title: "Sleep", color: "neutral", size: "small", blocks: [{ type: "stat", label: "Last night", value: "0", unit: "hours" }] },
  },
  {
    id: "savings", emoji: "💰", name: "Savings goal", desc: "Watch the bar fill", category: "Tracking",
    spec: { title: "Savings", color: "primary", size: "medium", blocks: [{ type: "stat", label: "Saved", value: "0", unit: "%" }, { type: "progress", label: "Toward your goal", value: 0 }] },
  },
  {
    id: "mood", emoji: "🙂", name: "Mood of the day", desc: "A single emoji", category: "Health",
    spec: { title: "Mood", color: "tertiary", size: "small", blocks: [{ type: "emoji", emoji: "🙂" }, { type: "text", text: "How are you feeling?", style: "label" }] },
  },
];

export const PROMPT_IDEAS = [
  "Water tracker with a big + button",
  "Countdown to my birthday on June 3",
  "Reading goal: 12 books this year, 4 done",
  "Morning routine checklist",
];
