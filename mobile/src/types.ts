import type { WidgetSpecInput } from "@openwidget/shared";

// One schema for app + API: the zod schema lives in @openwidget/shared.
export type WidgetSpec = WidgetSpecInput;
export type Block = WidgetSpec["blocks"][number];
export type WidgetColor = NonNullable<WidgetSpec["color"]>;

export interface TodoItem {
  id: string;
  text: string;
  done: boolean;
}

export interface WidgetState {
  counters: Record<number, number>;
  checks: Record<string, boolean>;
  /** Editable lists (the "todo" block), keyed by block index. Seeded from the spec until first edited. */
  lists?: Record<number, TodoItem[]>;
}

export interface StoredWidget {
  id: string;
  spec: WidgetSpec;
  prompt: string;
  createdAt: number;
  pinned?: boolean;
  state: WidgetState;
}

export interface Credits {
  monthly: number;
  topup: number;
  total: number;
  resetsAt: string;
}

export interface Country {
  code: string;
  name: string;
  currency: string;
}

/** Prices in the currency of the billing country. */
export interface Quote {
  country: string;
  currency: string;
  pro: number;
  topups: Record<"s" | "m" | "l", number>;
}

export interface Me {
  deviceId: string;
  plan: "free" | "pro";
  credits: Credits;
  subscription: { status: string; currentPeriodEnd: string | null; cancelAtPeriodEnd?: boolean } | null;
  maxWidgets: number;
  serverAi: boolean;
  billingLive: boolean;
  country?: string | null;
  quote?: Quote;
  countries?: Country[];
  pricing: {
    currency: string;
    plans: Record<"free" | "pro", { name: string; monthlyCredits: number; price: number; maxWidgets: number }>;
    topups: Record<"s" | "m" | "l", { credits: number; price: number }>;
    costs: { chat: number; widget: number };
    features?: { subscription: boolean; topup: boolean; byok: boolean };
  };
}

export interface ChatMsg {
  id: string;
  role: "user" | "assistant";
  content: string;
}

export interface HistoryItem {
  id: string;
  kind: "chat" | "build";
  title: string;
  ts: number;
  data: unknown; // chat: ChatMsg[]; build: { thread: unknown[]; editId: string | null }
}

export interface Draft {
  restore?: { id: string; thread: unknown[]; editId: string | null }; // reopen a saved build session
  prompt?: string;
  editId?: string;
  spec?: WidgetSpec;
}

export const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
