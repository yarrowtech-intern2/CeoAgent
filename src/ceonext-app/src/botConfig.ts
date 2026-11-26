// Client-side plumbing for the LED Dome bot's persisted tuning. Save writes
// to the backend only; Inflict writes the same way and also pushes the
// config to every currently-open bot instance (this tab via a window event,
// other tabs via BroadcastChannel) so the look updates without a reload.

import { fetchJSON } from "./api";

export type BotConfig = Record<string, unknown>;

const CHANNEL = "ceo-bot-config";

export async function fetchBotConfig(): Promise<BotConfig> {
  try {
    return await fetchJSON<BotConfig>("/api/bot-config");
  } catch {
    return {};
  }
}

export async function saveBotConfig(config: BotConfig): Promise<BotConfig> {
  return fetchJSON<BotConfig>("/api/bot-config", { method: "POST", body: JSON.stringify(config) });
}

export function inflictBotConfig(config: BotConfig) {
  window.dispatchEvent(new CustomEvent<BotConfig>(CHANNEL, { detail: config }));
  if (typeof BroadcastChannel === "undefined") return;
  const bc = new BroadcastChannel(CHANNEL);
  bc.postMessage(config);
  bc.close();
}

/** Calls `onChange` whenever another part of the app (or another tab) inflicts a new config. Returns an unsubscribe function. */
export function subscribeBotConfig(onChange: (config: BotConfig) => void): () => void {
  const onCustom = (e: Event) => onChange((e as CustomEvent<BotConfig>).detail);
  window.addEventListener(CHANNEL, onCustom);
  let bc: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== "undefined") {
    bc = new BroadcastChannel(CHANNEL);
    bc.onmessage = (e) => onChange(e.data as BotConfig);
  }
  return () => {
    window.removeEventListener(CHANNEL, onCustom);
    bc?.close();
  };
}
