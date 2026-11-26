import { Brain } from "lucide-react";
import { useLazyData } from "../useLazyData";
import { fetchJSON, type MemoryEntry } from "../api";
import { ModuleShell, EmptyState, LoadingState, Tag, CardGrid, ItemCard, IconBadge } from "../components/ui";

export default function Knowledge() {
  const { loading, data, error } = useLazyData("knowledge", () => fetchJSON<MemoryEntry[]>("/api/memory"));

  return (
    <ModuleShell title="Database" sub="Permanent, cross-agent memory.">
      {loading ? (
        <LoadingState />
      ) : error ? (
        <EmptyState message={error} />
      ) : data?.length ? (
        <CardGrid>
          {data.map((e) => (
            <ItemCard key={e.id}>
              <div className="flex items-center gap-3">
                <IconBadge icon={<Brain size={17} strokeWidth={2} />} />
                <div className="text-sm font-semibold flex-1">{e.title}</div>
              </div>
              <div className="text-[12.5px] text-text-muted">{(e.content || "").slice(0, 140)}</div>
              <div className="mt-2 flex gap-1.5 flex-wrap">
                <Tag>{e.source}</Tag>
              </div>
            </ItemCard>
          ))}
        </CardGrid>
      ) : (
        <EmptyState message="Nothing remembered yet." />
      )}
    </ModuleShell>
  );
}
