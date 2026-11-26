import { Sparkles, CheckCircle2 } from "lucide-react";
import { useLazyData } from "../useLazyData";
import { fetchJSON, type PlaybookItem } from "../api";
import { ModuleShell, EmptyState, LoadingState, CardGrid, ItemCard, IconBadge } from "../components/ui";

export default function Playbook() {
  const { loading, data, error } = useLazyData("playbook", () => fetchJSON<PlaybookItem[]>("/api/playbook"));

  return (
    <ModuleShell title="Playbook" sub="Deliverables produced by Sales/Marketing agents.">
      {loading ? (
        <LoadingState />
      ) : error ? (
        <EmptyState message={error} />
      ) : data?.length ? (
        <CardGrid>
          {data.map((i) => (
            <ItemCard key={i.id}>
              <div className="flex items-center gap-3">
                <IconBadge icon={<Sparkles size={17} strokeWidth={2} />} />
                <div className="text-sm font-semibold flex-1">{i.type}</div>
                {i.done && <CheckCircle2 size={16} className="text-success" />}
              </div>
              <div className="text-[12.5px] text-text-muted">
                {i.platform || ""}{" "}
                {i.link && (
                  <a href={i.link} target="_blank" rel="noopener" className="text-accent">
                    link
                  </a>
                )}
              </div>
              <div className="text-[12.5px] text-text-muted">{i.details || ""}</div>
            </ItemCard>
          ))}
        </CardGrid>
      ) : (
        <EmptyState message="No playbook items yet." />
      )}
    </ModuleShell>
  );
}
