import { useEffect, useRef } from "react";
import { fetchBotConfig, subscribeBotConfig, type BotConfig } from "../botConfig";

// Reuses ceopro's "LED Dome" bot verbatim — a self-contained Three.js module
// that injects its own canvas, styles, and animation loop into the
// container we hand it. It's loaded at runtime from its real served path
// (not bundled/copied) so ceopro's own file never needs touching, and a
// change there picks up here automatically. `@vite-ignore` stops Vite from
// trying to resolve this at build time; the browser resolves it like any
// other absolute-path module import.
interface LedBotInstance {
  setConfig(patch: BotConfig): void;
}
interface LedBotModule {
  mount(container: HTMLElement, opts?: Record<string, unknown>): LedBotInstance | null;
  unmount(): void;
  isSupported(): boolean;
  getInstance(): LedBotInstance | null;
}

export default function LedBotOrb({ onSpeak }: { onSpeak?: (text: string, holdMs: number) => void } = {}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    let mod: LedBotModule | null = null;
    let unsubscribe: (() => void) | null = null;
    // Built from a runtime value (not a string literal) so the bundler can't
    // try to resolve this at build time — it's loaded from its real served
    // path, same origin, at runtime in the browser.
    const specifier = `${window.location.origin}/preview/led-bot.js`;
    Promise.all([import(/* @vite-ignore */ specifier), fetchBotConfig()]).then(([m, config]) => {
      if (cancelled || !ref.current) return;
      mod = m.default as LedBotModule;
      if (!mod.isSupported()) return;
      // onSpeak callers (Home's title takeover) get the line mirrored via
      // onSay and the floating bubble suppressed — the line only lives in
      // the title while it's active, not in both places at once.
      const speech = onSpeak ? { onSay: onSpeak, silent: true } : true;
      mod.mount(ref.current, { speech, config });
      // Bot Studio's "Inflict" pushes new tuning here live — no reload needed.
      unsubscribe = subscribeBotConfig((next) => mod?.getInstance()?.setConfig(next));
    }).catch(() => {
      if (!cancelled && ref.current) ref.current.textContent = "Your assistant is ready.";
    });
    return () => {
      cancelled = true;
      unsubscribe?.();
      mod?.unmount();
    };
  }, []);

  return <div ref={ref} className="hero-bot" />;
}
