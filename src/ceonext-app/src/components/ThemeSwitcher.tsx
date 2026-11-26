import { useEffect, useRef, useState } from "react";
import { fetchJSON } from "../api";
import { useAppData } from "../AppData";
import { Check } from "lucide-react";
import { DesignSwitchIcon } from "./AnimatedIcons";

export const THEME_LABELS: Record<string, string> = {
  ceonext: "CeoNext",
  ceopro: "CeoPro",
  ceounik: "Original",
};

export default function ThemeSwitcher() {
  const { uiThemes, currentTheme } = useAppData();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [open]);

  async function switchTo(theme: string) {
    if (theme === currentTheme) return;
    await fetchJSON("/api/ui-theme", { method: "POST", body: JSON.stringify({ uiTheme: theme }) }).catch(() => null);
    location.href = "/";
  }

  const themes = (uiThemes.length ? uiThemes : ["ceonext", "ceopro", "ceounik"]).filter((theme) => theme !== "ceounik");

  return (
    <div className="theme-switcher" ref={ref}>
      <button type="button" className="topbar-icon-btn design-switch-btn" aria-label="Switch design" onClick={() => setOpen((o) => !o)}>
        <DesignSwitchIcon size={32} />
        <span className="tooltip-label">Switch design</span>
      </button>
      {open && (
        <div className="theme-switcher-menu">
          {themes.map((t) => (
            <button
              key={t}
              type="button"
              className={`theme-switcher-item${t === currentTheme ? " current" : ""}`}
              disabled={t === currentTheme}
              onClick={() => switchTo(t)}
            >
              <span>{THEME_LABELS[t] || t}</span>
              {t === currentTheme && <Check size={15} strokeWidth={2} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
