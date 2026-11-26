import { Bell, Menu, Moon, Sun } from "./AnimatedIcons";
import type { ViewKey } from "../nav";
import ThemeSwitcher from "./ThemeSwitcher";
import Clock from "./Clock";

export default function Topbar({
  dark,
  onToggleDark,
  onOpenMobile,
  onNavigate,
}: {
  dark: boolean;
  onToggleDark: () => void;
  onOpenMobile: () => void;
  onNavigate: (view: ViewKey) => void;
}) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <button type="button" className="topbar-menu-btn" onClick={onOpenMobile} aria-label="Open menu">
          <Menu size={22} strokeWidth={2} />
        </button>
      </div>
      <div className="topbar-actions">
        <Clock />
        <button type="button" className="topbar-icon-btn" aria-label="Agent activity" onClick={() => onNavigate("tasks")}>
          <Bell size={32} />
          <span className="tooltip-label">Agent activity</span>
        </button>
        <button type="button" className="topbar-icon-btn" onClick={onToggleDark} aria-label="Toggle light/dark">
          {dark ? <Sun size={32} /> : <Moon size={32} />}
          <span className="tooltip-label">Toggle light/dark</span>
        </button>
        <ThemeSwitcher />
      </div>
    </header>
  );
}
