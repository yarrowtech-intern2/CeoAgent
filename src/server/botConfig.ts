import { readDoc, writeDoc, docExists } from "../storage.js";
import { join } from "node:path";
import { getDataDir } from "../paths.js";

// Persists the LED Dome bot's visual tuning (see DEFAULT_CONFIG/CONFIG_SCHEMA
// in public/preview/led-bot.js) so the "Bot Studio" settings panel can save a
// look that survives reloads, scoped per tenant like every other settings.json.

function botConfigFile(): string {
  return join(getDataDir(), "bot-config.json");
}

export type BotConfig = Record<string, unknown>;

export function getBotConfig(): BotConfig {
  const file = botConfigFile();
  if (!docExists(file)) return {};
  try {
    return readDoc<BotConfig>(file) ?? {};
  } catch {
    return {};
  }
}

/** Replaces the saved config wholesale — the frontend always sends the full tuned object, not a partial patch. */
export function saveBotConfig(config: BotConfig): BotConfig {
  writeDoc(botConfigFile(), config);
  return config;
}
