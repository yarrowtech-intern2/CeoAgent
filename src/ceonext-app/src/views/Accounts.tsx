import { PlugZap } from "lucide-react";
import { useLazyData } from "../useLazyData";
import { fetchJSON, type Account } from "../api";
import { ModuleShell, EmptyState, LoadingState, Tag, CardGrid, ItemCard, IconBadge } from "../components/ui";

const CONNECTED_COLOR = { light: "#1d9a6c", dark: "#1d9a6c" };

export default function Accounts() {
  const { loading, data, error } = useLazyData("accounts", () => fetchJSON<Account[]>("/api/accounts"));

  return (
    <ModuleShell title="Accounts" sub="Connected integrations agents can use.">
      {loading ? (
        <LoadingState />
      ) : error ? (
        <EmptyState message={error} />
      ) : data?.length ? (
        <CardGrid>
          {data.map((a) => (
            <ItemCard key={a.key}>
              <div className="flex items-center gap-3">
                <IconBadge icon={<PlugZap size={17} strokeWidth={2} />} color={a.connected ? CONNECTED_COLOR : undefined} />
                <div className="text-sm font-semibold flex-1">{a.label}</div>
              </div>
              <div className="text-[12.5px] text-text-muted">{a.configHint || ""}</div>
              <div className="mt-2 flex gap-1.5 flex-wrap items-center">
                <Tag accent={a.connected}>{a.connected ? "connected" : "not connected"}</Tag>
                {a.connectUrl && (
                  <a href={a.connectUrl} className="text-[11px] px-2.5 py-0.5 rounded-full bg-accent-soft text-accent">
                    connect
                  </a>
                )}
                {a.signupUrl && (
                  <a
                    href={a.signupUrl}
                    target="_blank"
                    rel="noopener"
                    className="text-[11px] px-2.5 py-0.5 rounded-full bg-panel-muted text-text-muted"
                  >
                    sign up
                  </a>
                )}
              </div>
            </ItemCard>
          ))}
        </CardGrid>
      ) : (
        <EmptyState message="No integrations found." />
      )}
    </ModuleShell>
  );
}
