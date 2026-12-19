import { api } from "./api";
import { firebaseEvent, setFirebaseEnabled } from "./firebase";

type Props = Record<string, string | number | boolean>;

let enabled = true;
let queue: { type: string; props?: Props }[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;

export function setAnalyticsEnabled(v: boolean) {
  enabled = v;
  setFirebaseEnabled(v);
  if (!v) queue = [];
}

async function flush() {
  timer = null;
  const batch = queue.splice(0, 20);
  if (!batch.length) return;
  try {
    await api("/api/events", { method: "POST", body: { events: batch } });
  } catch {
    // analytics must never break the app
  }
  if (queue.length) timer = setTimeout(flush, 4000);
}

/** Anonymous, first-party event. Event types are snake_case, props hold no personal data. */
export function track(type: string, props?: Props) {
  if (!enabled) return;
  firebaseEvent(type, props);
  queue.push({ type, props });
  timer ??= setTimeout(flush, 4000);
}
