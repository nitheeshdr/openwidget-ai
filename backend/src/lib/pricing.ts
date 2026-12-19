import { collections, type SettingsDoc } from "./db";
import { COSTS, CURRENCY, FEATURES, PLANS, TOPUPS, type Pricing } from "./plans";

let cache: { at: number; value: Pricing } | null = null;

/** Defaults from plans.ts merged with admin overrides from the database. Cached for 15s. */
export async function getPricing(): Promise<Pricing> {
  if (cache && Date.now() - cache.at < 15_000) return cache.value;
  const { settings } = await collections();
  const o: Partial<SettingsDoc> = (await settings.findOne({ _id: "pricing" })) ?? {};
  const value: Pricing = {
    currency: CURRENCY,
    plans: {
      free: { ...PLANS.free, ...o.plans?.free },
      pro: { ...PLANS.pro, ...o.plans?.pro },
    },
    topups: {
      s: { ...TOPUPS.s, ...o.topups?.s },
      m: { ...TOPUPS.m, ...o.topups?.m },
      l: { ...TOPUPS.l, ...o.topups?.l },
    },
    costs: { ...COSTS, ...o.costs },
    features: { ...FEATURES, ...o.features },
  };
  cache = { at: Date.now(), value };
  return value;
}

export async function savePricing(patch: Pick<SettingsDoc, "plans" | "topups" | "costs" | "features">) {
  const { settings } = await collections();
  const sets: Record<string, number | boolean> = {};
  const flat = (prefix: string, obj: unknown) => {
    for (const [k, v] of Object.entries((obj ?? {}) as Record<string, unknown>)) {
      if (v && typeof v === "object") flat(`${prefix}.${k}`, v);
      else if (typeof v === "number" || typeof v === "boolean") sets[`${prefix}.${k}`] = v;
    }
  };
  flat("plans", patch.plans);
  flat("topups", patch.topups);
  flat("costs", patch.costs);
  flat("features", patch.features);
  if (Object.keys(sets).length) await settings.updateOne({ _id: "pricing" }, { $set: sets }, { upsert: true });
  cache = null;
}
