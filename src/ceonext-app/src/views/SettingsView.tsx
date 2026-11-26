import { useState } from "react";
import { useLazyData } from "../useLazyData";
import { fetchJSON, type SettingsField } from "../api";
import { ModuleShell, EmptyState, LoadingState, Tag, StatusDot } from "../components/ui";
import BotStudio from "../components/BotStudio";

function CredentialsPanel() {
  const { loading, data, error } = useLazyData("settings", () => fetchJSON<SettingsField[]>("/api/settings"));

  if (loading) return <LoadingState />;
  if (error) return <EmptyState message={error} />;

  const groups = new Map<string, SettingsField[]>();
  for (const f of data || []) {
    if (!groups.has(f.group)) groups.set(f.group, []);
    groups.get(f.group)!.push(f);
  }

  return groups.size ? (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {[...groups.entries()].map(([group, items]) => (
        <div className="bg-panel shadow-[var(--shadow-float)] rounded-md p-4" key={group}>
          <h3 className="text-[12px] text-text-faint uppercase tracking-wide mb-1 font-semibold">{group}</h3>
          {items.map((f, i) => (
            <div
              className={`flex items-center justify-between py-2.5 gap-3 px-2 -mx-2 rounded-sm transition-colors hover:bg-panel-muted ${i === 0 ? "" : "border-t border-border"}`}
              key={f.envVar}
            >
              <div className="flex items-center gap-2.5">
                <StatusDot live={f.isSet} pulse={false} />
                <div>
                  <div className="text-[13.5px]">{f.label}</div>
                  <div className="text-[11.5px] text-text-faint mt-0.5">{f.isSet ? f.masked || "set" : "not set"}</div>
                </div>
              </div>
              <Tag accent={f.isSet}>{f.isSet ? "connected" : "missing"}</Tag>
            </div>
          ))}
        </div>
      ))}
    </div>
  ) : (
    <EmptyState message="No settings fields found." />
  );
}

const TABS = [
  { key: "credentials", label: "Credentials" },
  { key: "bot-studio", label: "Bot Studio" },
] as const;

export default function SettingsView() {
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("credentials");

  return (
    <ModuleShell
      title="Settings"
      sub={
        tab === "credentials"
          ? "Credentials and configuration (read-only here — manage values in the classic dashboard for now)."
          : "Tune your assistant's look and feel."
      }
    >
      <div className="inline-flex gap-1 bg-panel-muted rounded-full p-1 mb-4">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            className={`text-[12.5px] px-3.5 py-1.5 rounded-full transition-colors ${
              tab === t.key ? "bg-panel text-text shadow-[var(--shadow-sm)]" : "text-text-muted hover:text-text"
            }`}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === "credentials" ? <CredentialsPanel /> : <BotStudio />}
    </ModuleShell>
  );
}
