import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { AuthError, fetchJSON, type Department, type RunSummary, type Tenant, type UiThemeInfo } from "./api";

interface AppDataValue {
  booting: boolean;
  authError: boolean;
  tenant: Tenant | null;
  departments: Department[];
  runs: RunSummary[];
  uiThemes: string[];
  currentTheme: string;
  refreshRuns: () => Promise<void>;
}

const AppDataContext = createContext<AppDataValue | null>(null);

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [booting, setBooting] = useState(true);
  const [authError, setAuthError] = useState(false);
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [runs, setRuns] = useState<RunSummary[]>([]);
  const [uiThemes, setUiThemes] = useState<string[]>([]);
  const [currentTheme, setCurrentTheme] = useState("ceonext");

  const refreshRuns = useCallback(async () => {
    try {
      setRuns(await fetchJSON<RunSummary[]>("/api/runs"));
    } catch {
      /* keep last known runs on a transient failure */
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const [t, d, r, theme] = await Promise.all([
          fetchJSON<Tenant>("/api/auth/me"),
          fetchJSON<Department[]>("/api/departments"),
          fetchJSON<RunSummary[]>("/api/runs"),
          fetchJSON<UiThemeInfo>("/api/ui-theme"),
        ]);
        setTenant(t);
        setDepartments(d);
        setRuns(r);
        setUiThemes(theme.themes);
        setCurrentTheme(theme.uiTheme);
      } catch (err) {
        if (err instanceof AuthError) setAuthError(true);
      }
      setBooting(false);
    })();
    // Keep the recent-activity list and the bot's run-aware reactions fresh
    // without the user needing to navigate away and back.
    const interval = setInterval(() => {
      fetchJSON<RunSummary[]>("/api/runs").then(setRuns).catch(() => {});
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  // The reused LED Dome bot module reads `globalThis.state.runs` to react to
  // run activity (see led-bot.js's watchRuns()) — keep that mirror in sync so
  // it still comes alive here instead of silently no-op'ing.
  useEffect(() => {
    (globalThis as unknown as { state?: { runs: RunSummary[] } }).state = { runs };
  }, [runs]);

  return (
    <AppDataContext.Provider value={{ booting, authError, tenant, departments, runs, uiThemes, currentTheme, refreshRuns }}>
      {children}
    </AppDataContext.Provider>
  );
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error("useAppData must be used within AppDataProvider");
  return ctx;
}
