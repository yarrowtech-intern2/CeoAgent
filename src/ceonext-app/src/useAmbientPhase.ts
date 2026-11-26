import { useEffect, useRef, useState } from "react";

// Home page ambient effects: the orbit runs continuously, but the ripple and
// floating icons each take a turn at a random interval so the page reads as
// "occasionally comes alive" rather than constantly busy. Idle (no effect)
// is the default and most common state.
export type AmbientPhase = "idle" | "ripple" | "icons";

const RIPPLE_MS = 8_000;
const ICONS_MS = 13_000;
const MIN_DELAY_MS = 6_000;
const MAX_DELAY_MS = 15_000;
const MOBILE_BREAKPOINT = 640;

function effectsAllowed(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if (window.innerWidth < MOBILE_BREAKPOINT) return false;
  return true;
}

export function useAmbientPhase(): AmbientPhase {
  const [phase, setPhase] = useState<AmbientPhase>("idle");
  const timerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;

    function scheduleNext() {
      const delay = MIN_DELAY_MS + Math.random() * (MAX_DELAY_MS - MIN_DELAY_MS);
      timerRef.current = window.setTimeout(runEffect, delay);
    }

    function runEffect() {
      if (cancelled) return;
      if (!effectsAllowed()) {
        scheduleNext();
        return;
      }
      const next: AmbientPhase = Math.random() < 0.5 ? "ripple" : "icons";
      setPhase(next);
      timerRef.current = window.setTimeout(() => {
        if (cancelled) return;
        setPhase("idle");
        scheduleNext();
      }, next === "ripple" ? RIPPLE_MS : ICONS_MS);
    }

    scheduleNext();
    return () => {
      cancelled = true;
      window.clearTimeout(timerRef.current);
    };
  }, []);

  return phase;
}
