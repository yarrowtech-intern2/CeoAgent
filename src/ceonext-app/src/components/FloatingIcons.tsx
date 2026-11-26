import { useEffect, useState, type CSSProperties } from "react";
import { MessageCircle, Users, ListChecks, Handshake, BookOpen, ChartColumn, Sparkles, Star } from "lucide-react";

// Ambient background effect for Home: while `active`, icons spawn (hidden
// under the sidebar, see .floating-icons-layer's containing block) and
// drift off to the right, fading in/out along the way — always one of the
// two brand accent colors (same "family" every time), only size/speed/
// drift/peak-opacity vary per icon. Color is a lucide icon's stroke
// (`currentColor`), not a background-clip gradient — a background can't
// paint through an <svg> child, only through actual text glyphs.
const ICONS = [MessageCircle, Users, ListChecks, Handshake, BookOpen, ChartColumn, Sparkles, Star];
const COLORS = ["var(--accent-a)", "var(--accent-b)", "color-mix(in srgb, var(--accent-a) 50%, var(--accent-b) 50%)"];
const SPAWN_INTERVAL_MS = 900;

interface FloatIcon {
  id: number;
  Icon: (typeof ICONS)[number];
  color: string;
  size: number;
  top: number;
  duration: number;
  drift: number;
  peakOpacity: number;
}

let nextId = 0;

export default function FloatingIcons({ active }: { active: boolean }) {
  const [icons, setIcons] = useState<FloatIcon[]>([]);

  useEffect(() => {
    if (!active) return;
    function spawn() {
      setIcons((cur) => [
        ...cur,
        {
          id: nextId++,
          Icon: ICONS[Math.floor(Math.random() * ICONS.length)],
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          size: 16 + Math.random() * 30,
          top: 8 + Math.random() * 80,
          duration: 10 + Math.random() * 8,
          drift: 20 + Math.random() * 60,
          peakOpacity: 0.35 + Math.random() * 0.4,
        },
      ]);
    }
    spawn();
    const id = window.setInterval(spawn, SPAWN_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [active]);

  function remove(id: number) {
    setIcons((cur) => cur.filter((i) => i.id !== id));
  }

  if (!icons.length) return null;

  return (
    <div className="floating-icons-layer" aria-hidden="true">
      {icons.map((i) => (
        <span
          key={i.id}
          className="floating-icon"
          style={
            {
              top: `${i.top}%`,
              color: i.color,
              animationDuration: `${i.duration}s`,
              "--drift": `${i.drift}px`,
              "--peak-opacity": i.peakOpacity,
            } as CSSProperties
          }
          onAnimationEnd={() => remove(i.id)}
        >
          <i.Icon size={i.size} strokeWidth={1.6} />
        </span>
      ))}
    </div>
  );
}
