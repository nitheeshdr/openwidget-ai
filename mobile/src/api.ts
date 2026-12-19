import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

// Android emulator reaches the host machine at 10.0.2.2. For a physical phone set
// EXPO_PUBLIC_API_URL to your computer's LAN address (e.g. http://192.168.1.20:3000).
const DEFAULT_URL = Platform.OS === "android" ? "http://10.0.2.2:3000" : "http://localhost:3000";
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? DEFAULT_URL;

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
  }
}

const TOKEN_KEY = "device_token";
let registering: Promise<string> | null = null;

async function register(): Promise<string> {
  registering ??= (async () => {
    let res: Response;
    try {
      res = await fetch(`${API_URL}/api/device/register`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ platform: Platform.OS, appVersion: Constants.expoConfig?.version }),
      });
    } catch {
      throw new ApiError(0, "Can't reach the server. Check your connection.", "network");
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.token) throw new ApiError(res.status, data.error ?? "Couldn't set up your device", data.code);
    await SecureStore.setItemAsync(TOKEN_KEY, data.token);
    return data.token as string;
  })().finally(() => {
    registering = null;
  });
  return registering;
}

async function getToken() {
  return (await SecureStore.getItemAsync(TOKEN_KEY)) ?? register();
}

export async function clearToken() {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

interface Opts {
  method?: "GET" | "POST" | "DELETE";
  body?: unknown;
  byok?: string | null;
}

export async function api<T>(path: string, opts: Opts = {}, retry = true): Promise<T> {
  const token = await getToken();
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: opts.method ?? (opts.body ? "POST" : "GET"),
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
        ...(opts.byok ? { "x-user-api-key": opts.byok } : {}),
      },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection.", "network");
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && data.code === "unauthorized" && retry) {
    await clearToken(); // server forgot this device (e.g. DB reset): register again
    return api<T>(path, opts, false);
  }
  if (!res.ok) throw new ApiError(res.status, data.error ?? "Something went wrong", data.code);
  return data as T;
}
