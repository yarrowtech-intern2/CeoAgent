import { useEffect, useRef, useState } from "react";
import { fetchBotConfig, saveBotConfig, inflictBotConfig, type BotConfig } from "../botConfig";

// Tuning controls for the LED Dome bot, generated from led-bot.js's own
// CONFIG_SCHEMA (loaded at runtime, same trick as LedBotOrb) so this panel
// never drifts out of sync with whatever knobs the bot module actually has.
// "Save" persists quietly; "Inflict" persists AND pushes the config to every
// open bot instance (this tab + others) right now, via botConfig.ts.

type SliderSpec = [string, string, number, number, number];
type ColorSpec = [string, string, "color"];
type ToggleSpec = [string, string, "toggle"];
type SelectSpec = [string, string, "select", [string, string][]];
type FieldSpec = SliderSpec | ColorSpec | ToggleSpec | SelectSpec;
type ConfigSchema = [string, FieldSpec[]][];

interface LedBotPreviewInstance {
  setConfig(patch: BotConfig): void;
  getConfig(): BotConfig;
  destroy(): void;
}
interface LedBotModule {
  DEFAULT_CONFIG: BotConfig;
  CONFIG_SCHEMA: ConfigSchema;
  isSupported(): boolean;
  create(container: HTMLElement, opts?: Record<string, unknown>): LedBotPreviewInstance;
}

function isSlider(f: FieldSpec): f is SliderSpec {
  return typeof f[2] === "number";
}
function isSelect(f: FieldSpec): f is SelectSpec {
  return f[2] === "select";
}

// Not part of CONFIG_SCHEMA (led-bot.js handles it as a dedicated 4-color
// array keyed by mode index) — mirrors the "Mode colours" section in bot-lab.
const MODE_NAMES = ["Ready", "Thinking", "Celebrate", "Review"];

function Toast({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-text text-panel text-[13px] px-3.5 py-2 rounded-md shadow-[var(--shadow-md)] z-50">
      {text}
    </div>
  );
}

export default function BotStudio() {
  const previewRef = useRef<HTMLDivElement | null>(null);
  const modRef = useRef<LedBotModule | null>(null);
  const instanceRef = useRef<LedBotPreviewInstance | null>(null);
  const [schema, setSchema] = useState<ConfigSchema | null>(null);
  const [config, setConfig] = useState<BotConfig | null>(null);
  const [unsupported, setUnsupported] = useState(false);
  const [busy, setBusy] = useState<"save" | "inflict" | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  function showToast(text: string) {
    setToast(text);
    setTimeout(() => setToast(null), 1800);
  }

  useEffect(() => {
    let cancelled = false;
    const specifier = `${window.location.origin}/preview/led-bot.js`;
    Promise.all([import(/* @vite-ignore */ specifier), fetchBotConfig()]).then(([m, saved]) => {
      if (cancelled) return;
      const mod = m.default as LedBotModule;
      modRef.current = mod;
      setSchema(mod.CONFIG_SCHEMA);
      const merged = { ...mod.DEFAULT_CONFIG, ...saved };
      setConfig(merged);
      if (!mod.isSupported()) {
        setUnsupported(true);
        return;
      }
      if (previewRef.current) {
        instanceRef.current = mod.create(previewRef.current, { globalSync: false, config: merged });
      }
    });
    return () => {
      cancelled = true;
      instanceRef.current?.destroy();
    };
  }, []);

  function setField(key: string, value: unknown) {
    setConfig((c) => (c ? { ...c, [key]: value } : c));
    instanceRef.current?.setConfig({ [key]: value });
  }

  function setModeColor(index: number, value: string) {
    setConfig((c) => {
      if (!c) return c;
      const colors = [...(c.modeColors as string[])];
      colors[index] = value;
      instanceRef.current?.setConfig({ modeColors: colors });
      return { ...c, modeColors: colors };
    });
  }

  async function handleSave() {
    if (!config) return;
    setBusy("save");
    try {
      await saveBotConfig(config);
      showToast("Saved — takes effect on next reload.");
    } catch {
      showToast("Couldn't save. Try again.");
    } finally {
      setBusy(null);
    }
  }

  async function handleInflict() {
    if (!config) return;
    setBusy("inflict");
    try {
      await saveBotConfig(config);
      inflictBotConfig(config);
      showToast("Inflicted — live everywhere, right now.");
    } catch {
      showToast("Couldn't apply. Try again.");
    } finally {
      setBusy(null);
    }
  }

  function handleReset() {
    const mod = modRef.current;
    if (!mod) return;
    setConfig(mod.DEFAULT_CONFIG);
    instanceRef.current?.setConfig(mod.DEFAULT_CONFIG);
  }

  return (
    <div className="bg-panel shadow-[var(--shadow-float)] rounded-md p-4 mt-4">
      <div className="flex items-baseline justify-between gap-3 mb-3 flex-wrap">
        <div>
          <h3 className="text-[14px] font-semibold m-0">Bot Studio</h3>
          <p className="text-[12.5px] text-text-muted mt-1 mb-0">Tune your assistant's look, then save it or push it live.</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            className="text-[12.5px] px-3 py-1.5 rounded-full border border-border bg-panel hover:bg-panel-muted transition-colors"
            onClick={handleReset}
            disabled={!schema}
          >
            Reset to defaults
          </button>
          <button
            type="button"
            className="text-[12.5px] px-3 py-1.5 rounded-full border border-border bg-panel hover:bg-panel-muted transition-colors disabled:opacity-50"
            onClick={handleSave}
            disabled={!config || busy !== null}
          >
            {busy === "save" ? "Saving…" : "Save"}
          </button>
          <button
            type="button"
            className="text-[12.5px] px-3.5 py-1.5 rounded-full bg-text text-panel hover:opacity-85 transition-opacity disabled:opacity-50"
            onClick={handleInflict}
            disabled={!config || busy !== null}
          >
            {busy === "inflict" ? "Inflicting…" : "Save and inflict"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)] gap-5">
        <div className="flex flex-col items-center justify-center bg-panel-muted rounded-md p-4 min-h-[220px]">
          {unsupported ? (
            <p className="text-[12.5px] text-text-faint text-center">WebGL isn't available in this browser, so the preview can't render.</p>
          ) : (
            <div ref={previewRef} className="hero-bot" style={{ width: 160, height: 160 }} />
          )}
        </div>

        {!schema || !config ? (
          <p className="text-[12.5px] text-text-faint">Loading tuning controls…</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-4">
            <div className="flex flex-col gap-2.5">
              <h4 className="text-[11px] text-text-faint uppercase tracking-wide font-semibold m-0">Mode colours</h4>
              {MODE_NAMES.map((name, i) => (
                <label key={name} className="grid grid-cols-[100px_1fr] items-center gap-2 text-[12.5px]">
                  <span className="text-text-muted">{name}</span>
                  <input
                    type="color"
                    value={(config.modeColors as string[])[i]}
                    onChange={(e) => setModeColor(i, e.target.value)}
                    className="w-full h-7 rounded-md border border-border bg-transparent p-0.5"
                  />
                </label>
              ))}
            </div>
            {schema.map(([group, fields]) => (
              <div key={group} className="flex flex-col gap-2.5">
                <h4 className="text-[11px] text-text-faint uppercase tracking-wide font-semibold m-0">{group}</h4>
                {fields.map((f) => {
                  const [key, label] = f;
                  const value = config[key];
                  if (isSlider(f)) {
                    const [, , min, max, step] = f;
                    return (
                      <label key={key} className="grid grid-cols-[100px_1fr_40px] items-center gap-2 text-[12.5px]">
                        <span className="text-text-muted">{label}</span>
                        <input
                          type="range"
                          min={min}
                          max={max}
                          step={step}
                          value={Number(value)}
                          onChange={(e) => setField(key, Number(e.target.value))}
                        />
                        <output className="text-right text-[11.5px] text-text-faint tabular-nums">
                          {Number(value).toFixed(2).replace(/\.?0+$/, "") || "0"}
                        </output>
                      </label>
                    );
                  }
                  if (f[2] === "color") {
                    return (
                      <label key={key} className="grid grid-cols-[100px_1fr] items-center gap-2 text-[12.5px]">
                        <span className="text-text-muted">{label}</span>
                        <input
                          type="color"
                          value={String(value)}
                          onChange={(e) => setField(key, e.target.value)}
                          className="w-full h-7 rounded-md border border-border bg-transparent p-0.5"
                        />
                      </label>
                    );
                  }
                  if (f[2] === "toggle") {
                    return (
                      <label key={key} className="flex items-center gap-2 text-[12.5px]">
                        <input type="checkbox" checked={Boolean(value)} onChange={(e) => setField(key, e.target.checked)} />
                        <span className="text-text-muted">{label}</span>
                      </label>
                    );
                  }
                  if (isSelect(f)) {
                    const options = f[3];
                    return (
                      <label key={key} className="grid grid-cols-[100px_1fr] items-center gap-2 text-[12.5px]">
                        <span className="text-text-muted">{label}</span>
                        <select
                          value={String(value)}
                          onChange={(e) => setField(key, e.target.value)}
                          className="text-[12.5px] px-2 py-1 rounded-md border border-border bg-panel"
                        >
                          {options.map(([v, l]) => (
                            <option key={v} value={v}>
                              {l}
                            </option>
                          ))}
                        </select>
                      </label>
                    );
                  }
                  return null;
                })}
              </div>
            ))}
          </div>
        )}
      </div>
      <Toast text={toast} />
    </div>
  );
}
