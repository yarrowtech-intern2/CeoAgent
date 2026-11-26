import { useEffect, useState } from "react";
import { useAppData } from "./AppData";
import type { ViewKey } from "./nav";
import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import Home from "./views/Home";
import Chat from "./views/Chat";
import Agents from "./views/Agents";
import Tasks from "./views/Tasks";
import Crm from "./views/Crm";
import Playbook from "./views/Playbook";
import Portfolio from "./views/Portfolio";
import Scheduler from "./views/Scheduler";
import Knowledge from "./views/Knowledge";
import Documents from "./views/Documents";
import Files from "./views/Files";
import Accounts from "./views/Accounts";
import Tools from "./views/Tools";
import Analytics from "./views/Analytics";
import SettingsView from "./views/SettingsView";
import { startRun } from "./useRunStream";
import type { Attachment } from "./api";

function useDarkMode() {
  const [theme, setTheme] = useState(() => localStorage.getItem("ceonextTheme") || "");
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark" || theme === "light") root.setAttribute("data-theme", theme);
    else root.removeAttribute("data-theme");
  }, [theme]);
  const dark = theme === "dark" || (theme === "" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  function toggle() {
    const next = dark ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("ceonextTheme", next);
  }
  return { dark, toggle };
}

export default function App() {
  const { booting, authError, refreshRuns } = useAppData();
  const { dark, toggle } = useDarkMode();
  const [view, setView] = useState<ViewKey>("home");
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem("ceonextSidebarCollapsed") === "1");
  const [mobileOpen, setMobileOpen] = useState(false);

  function navigate(v: ViewKey) {
    if (v !== "chat") setActiveRunId(null);
    setView(v);
    setMobileOpen(false);
  }

  function openRun(id: string) {
    setActiveRunId(id);
    setView("chat");
    setMobileOpen(false);
  }

  async function submitGoal(goal: string, attachments?: Attachment[]) {
    try {
      const id = await startRun(goal, attachments);
      await refreshRuns();
      openRun(id);
    } catch (err) {
      alert((err as Error).message || "Failed to start run");
    }
  }

  function toggleCollapsed() {
    setCollapsed((c) => {
      localStorage.setItem("ceonextSidebarCollapsed", c ? "0" : "1");
      return !c;
    });
  }

  if (authError) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p>You need to sign in first.</p>
          <a href="/" className="text-accent font-semibold">
            Go to sign in
          </a>
        </div>
      </div>
    );
  }

  if (booting) return <div className="p-10 text-center text-text-faint text-[13px]">Loading…</div>;

  return (
    <div className={`shell${collapsed ? " collapsed" : ""}`}>
      <Sidebar
        view={view}
        onNavigate={navigate}
        collapsed={collapsed}
        onToggleCollapsed={toggleCollapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="main">
        <Topbar dark={dark} onToggleDark={toggle} onOpenMobile={() => setMobileOpen(true)} onNavigate={navigate} />
        <div className="content">
          {(view === "home" || view === "chat") && !activeRunId && (
            <Home onSubmitGoal={submitGoal} onOpenRun={openRun} onNavigate={navigate} />
          )}
          {activeRunId && <Chat runId={activeRunId} />}
          {view === "agents" && <Agents />}
          {view === "tasks" && <Tasks onOpenRun={openRun} />}
          {view === "crm" && <Crm />}
          {view === "playbook" && <Playbook />}
          {view === "portfolio" && <Portfolio />}
          {view === "scheduler" && <Scheduler />}
          {view === "knowledge" && <Knowledge />}
          {view === "documents" && <Documents />}
          {view === "files" && <Files />}
          {view === "accounts" && <Accounts />}
          {view === "tools" && <Tools />}
          {view === "analytics" && <Analytics />}
          {view === "settings" && <SettingsView />}
        </div>
      </div>
    </div>
  );
}
