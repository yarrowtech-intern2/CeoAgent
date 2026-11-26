import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, MessageCircle, Users, ListChecks, Handshake, BookOpen, ChartColumn } from "lucide-react";
import type { ViewKey } from "../nav";
import LedBotOrb from "./LedBotOrb";

// Six cards orbiting the bot in true elliptical 3D (draggable, depth-sorted,
// slows on hover) — ported from ceopro's Home page. The physics live in
// orbit-3d.js, loaded at runtime the same way LedBotOrb loads led-bot.js, so
// this component only has to render the expected DOM shape and hand it off.
const ORBIT_ACTIONS: { key: ViewKey; label: string; icon: typeof MessageCircle; bg: string; fg: string }[] = [
  { key: "chat", label: "Chat", icon: MessageCircle, bg: "color-mix(in srgb, var(--accent-a) 16%, transparent)", fg: "var(--accent-a)" },
  { key: "agents", label: "Agents", icon: Users, bg: "color-mix(in srgb, #0891b2 16%, transparent)", fg: "#0891b2" },
  { key: "tasks", label: "Tasks", icon: ListChecks, bg: "color-mix(in srgb, #c25e1a 18%, transparent)", fg: "#c25e1a" },
  { key: "crm", label: "CRM", icon: Handshake, bg: "color-mix(in srgb, #7c4a21 16%, transparent)", fg: "#7c4a21" },
  { key: "playbook", label: "Playbook", icon: BookOpen, bg: "color-mix(in srgb, var(--success) 18%, transparent)", fg: "var(--success)" },
  { key: "analytics", label: "Analytics", icon: ChartColumn, bg: "color-mix(in srgb, #e87ba4 20%, transparent)", fg: "#e87ba4" },
];

interface Orbit3DModule {
  mount(container: HTMLElement): unknown;
  destroy(): void;
}

// 15 rings fired back to back (each starting while the last is still
// expanding, like a real water ripple) so the whole sequence exactly fills
// the 8s "ripple" phase: 14 staggers * 0.4s + one 2.4s ring lifetime = 8s.
const RING_COUNT = 15;
const RING_STAGGER_S = 0.4;
const RING_DELAYS = Array.from({ length: RING_COUNT }, (_, i) => i * RING_STAGGER_S);

/** orbit-3d.js (ceopro's, reused as-is — see the module comment above) gives
 * its orbit ellipse a hard-floor radius of 160px regardless of container
 * width, so on a narrow phone the ellipse is nearly as wide as the screen
 * itself. With all 6 cards (each up to ~155px wide) sharing that same
 * crowded ellipse, they collide — fixable from this side only by giving the
 * physics engine fewer cards to space out, not by editing its math. */
const NARROW_QUERY = "(max-width: 480px)";

export default function OrbitCards({
  onNavigate,
  onSpeak,
  rippleActive,
}: {
  onNavigate: (v: ViewKey) => void;
  onSpeak?: (text: string, holdMs: number) => void;
  rippleActive?: boolean;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [isNarrow, setIsNarrow] = useState(() => window.matchMedia(NARROW_QUERY).matches);

  useEffect(() => {
    const mql = window.matchMedia(NARROW_QUERY);
    const onChange = () => setIsNarrow(mql.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  // Re-mounts (destroy + mount) whenever the breakpoint flips — the engine
  // only reads which .orbit-card elements exist once, at mount time, so a
  // card-count change needs a fresh mount to be seen, not just a re-render.
  useEffect(() => {
    let cancelled = false;
    let mod: Orbit3DModule | null = null;
    const specifier = `${window.location.origin}/preview/orbit-3d.js`;
    import(/* @vite-ignore */ specifier).then(() => {
      if (cancelled || !ref.current) return;
      mod = (window as unknown as { Orbit3D: Orbit3DModule }).Orbit3D;
      mod.mount(ref.current);
    });
    return () => {
      cancelled = true;
      mod?.destroy();
    };
  }, [isNarrow]);

  const actions = isNarrow ? ORBIT_ACTIONS.slice(0, 3) : ORBIT_ACTIONS;

  return (
    <div className="orbit" ref={ref}>
      {rippleActive && (
        <div className="bot-ripple" aria-hidden="true">
          {RING_DELAYS.map((delay, i) => (
            <span key={i} className="bot-ripple-ring" style={{ animationDelay: `${delay}s` }} />
          ))}
        </div>
      )}
      <div className="orbit-sphere" aria-hidden="true">
        <LedBotOrb onSpeak={onSpeak} />
      </div>
      <div className="orbit-carousel">
        {actions.map((a) => (
          <button type="button" key={a.key} className="orbit-card" onClick={() => onNavigate(a.key)}>
            <span className="orbit-card-icon" style={{ background: a.bg, color: a.fg }}>
              <a.icon size={13} strokeWidth={2.2} />
            </span>
            <span className="orbit-card-body">
              <span className="orbit-card-title">
                {a.label}
                <ArrowUpRight size={12} strokeWidth={2.3} />
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
