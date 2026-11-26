import { useEffect, useRef, useState } from "react";
import OrbitCards from "../components/OrbitCards";
import FloatingIcons from "../components/FloatingIcons";
import PromptBar from "../components/PromptBar";
import Rail from "../components/Rail";
import { useAppData } from "../AppData";
import { useTypewriter } from "../useTypewriter";
import { useAmbientPhase } from "../useAmbientPhase";
import { ArrowUpRight, BarChart3, Target, Megaphone, CalendarDays } from "lucide-react";
import type { Attachment } from "../api";
import type { ViewKey } from "../nav";

const SUGGESTIONS = [
  { text: "Summarize this week's agent activity", icon: BarChart3 },
  { text: "Find 10 new leads for our product", icon: Target },
  { text: "Draft a LinkedIn post about our launch", icon: Megaphone },
  { text: "Plan next week's content calendar", icon: CalendarDays },
];

// Each message is written as two short, fixed lines (a literal newline,
// rendered with white-space: pre-line on .hero-heading) — kept well under
// ~24 characters per line so neither half wraps again on its own at the
// largest heading font size, which would turn 2 lines into 4.
const HEADLINES = [
  "Good to see you back,\nI've missed you around.",
  "Everything's quiet now,\nready when you are.",
  "Your agents are ready,\nwhenever you need them.",
  "Take your time today,\nI'll be right here.",
];

export default function Home({
  onSubmitGoal,
  onOpenRun,
  onNavigate,
}: {
  onSubmitGoal: (goal: string, attachments?: Attachment[]) => void;
  onOpenRun: (id: string) => void;
  onNavigate: (v: ViewKey) => void;
}) {
  const { tenant } = useAppData();
  const name = tenant?.name?.split(" ")[0] || "there";
  const headline = useTypewriter(HEADLINES, { typeSpeed: 22, deleteSpeed: 14, pause: 12000 });
  const ambientPhase = useAmbientPhase();

  // While the bot has something to say, its line takes over the title (typed
  // out the same way the headline is) instead of showing in a bubble under
  // the orb — see LedBotOrb's onSpeak/silent plumbing. revertTimer swaps it
  // back to the normal rotating headline once the line's hold time is up.
  const [spokenLine, setSpokenLine] = useState<string | null>(null);
  const [typedSpoken, setTypedSpoken] = useState("");
  const revertTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (!spokenLine) {
      setTypedSpoken("");
      return;
    }
    const chars = Array.from(spokenLine);
    let i = 0;
    const id = setInterval(() => {
      i += 1;
      setTypedSpoken(chars.slice(0, i).join(""));
      if (i >= chars.length) clearInterval(id);
    }, 22);
    return () => clearInterval(id);
  }, [spokenLine]);

  useEffect(() => () => clearTimeout(revertTimer.current), []);

  function handleSpeak(text: string, holdMs: number) {
    clearTimeout(revertTimer.current);
    setSpokenLine(text);
    revertTimer.current = setTimeout(() => setSpokenLine(null), holdMs);
  }

  return (
    <div className="workspace">
      <FloatingIcons active={ambientPhase === "icons"} />
      <section className="hero">
        <div className="hero-intro">
          <p className="hero-eyebrow">Your workspace, {name}</p>
          <h1 className="hero-heading">
            {spokenLine ? typedSpoken : headline}
            <span className="typing-cursor" aria-hidden="true" />
          </h1>
        </div>
        <div className="dome-stage">
          <OrbitCards onNavigate={onNavigate} onSpeak={handleSpeak} rippleActive={ambientPhase === "ripple"} />
        </div>
        <PromptBar placeholder="Describe a task for your team…" onSubmit={onSubmitGoal} allowAttachments />
        <div className="suggestions" aria-label="Suggested tasks">
          {SUGGESTIONS.map((s, i) => (
            <button
              type="button"
              className="suggestion-chip"
              key={s.text}
              style={{ animationDelay: `${i * 70}ms` }}
              onClick={() => onSubmitGoal(s.text)}
            >
              <span className="suggestion-chip-icon">
                <s.icon size={15} strokeWidth={2.2} />
              </span>
              <span className="suggestion-chip-text">{s.text}</span>
              <ArrowUpRight size={16} strokeWidth={2.3} className="suggestion-chip-go" aria-hidden="true" />
            </button>
          ))}
        </div>
      </section>
      <Rail onOpenRun={onOpenRun} />
    </div>
  );
}
